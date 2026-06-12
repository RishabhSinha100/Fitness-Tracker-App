import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { FlatList, Pressable as GHPressable } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Colors, TrackerColors } from '../theme/colors';
import { fontFamily, fontSize, Fonts } from '../theme/typography';
import { Radius, Spacing } from '../theme/spacing';
import IconProgressRing from '../components/IconProgressRing';
import MealTrackSheet from '../components/MealTrackSheet';
import {
  DEFAULT_DAILY_CALORIES,
  DEFAULT_MACRO_TARGETS,
  useHomeBootstrap,
} from '../context/HomeBootstrapContext';
import {
  DEFAULT_WATER_GLASS_GOAL,
  EMPTY_MEAL_CALORIES_EATEN,
  formatWaterTrackerSubtitle,
  loadDailyTrackToday,
  waterDrinkProgressPercent,
} from '../firebase/dailyTrackFirestore';
import { loadTodayWorkoutCaloriesBurned } from '../firebase/completedExerciseFirestore';
import {
  loadGoalWeightKgFromFirestore,
  loadUserProfileFromFirestore,
} from '../firebase/profileFirestore';
import { HOME_STACK_ROUTES, TAB_ROUTES } from '../navigation/routeNames';
import {
  calculateWorkoutBurnGoalFromMedical,
  formatWeightGoalSubtitle,
  formatWorkoutGoalSubtitle,
  workoutBurnProgressPercent,
} from '../utils/fitnessCalculations';
import { useHomeProgressiveMount } from '../hooks/useDeferredMount';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { moderateScale } from '../utils/scaling';

const ACCENT = Colors.primary;
const PLUS_GREEN = TrackerColors.green;
const PLUS_BLUE = TrackerColors.blue;
const PLUS_YELLOW = TrackerColors.yellow;
const PLUS_ICON_SIZE = moderateScale(11);
const PLUS_BOX_SIZE = moderateScale(26);
const SNAP_COLLAPSED_RATIO = 0.7;
const SNAP_EXPANDED_RATIO = 0.9;
const MIN_SHEET_LAYOUT_HEIGHT = 320;
const MIN_COLLAPSED_SNAP = 240;
const MIN_EXPANDED_SNAP = 320;

function getSafeSnapPoints(screenHeight) {
  const height = Math.max(screenHeight, MIN_SHEET_LAYOUT_HEIGHT);
  return [
    Math.max(Math.round(height * SNAP_COLLAPSED_RATIO), MIN_COLLAPSED_SNAP),
    Math.max(Math.round(height * SNAP_EXPANDED_RATIO), MIN_EXPANDED_SNAP),
  ];
}

function getCollapsedSheetHeight(screenHeight) {
  return getSafeSnapPoints(screenHeight)[0];
}

const HEALTH_METRICS = [
  {
    id: 'weight',
    label: 'Weight',
    icon: 'scale-outline',
    plusColor: PLUS_GREEN,
    iconColor: PLUS_GREEN,
    progress: 0,
  },
  {
    id: 'workout',
    label: 'Workout',
    icon: 'barbell-outline',
    plusColor: PLUS_YELLOW,
    iconColor: PLUS_YELLOW,
    progress: 0,
  },
  {
    id: 'water',
    label: 'Water',
    icon: 'water-outline',
    plusColor: PLUS_BLUE,
    iconColor: PLUS_BLUE,
    progress: 0,
  },
  {
    id: 'steps',
    label: 'Steps',
    icon: 'footsteps-outline',
    plusColor: PLUS_GREEN,
    iconColor: PLUS_GREEN,
    progress: 0,
    subtitle: 'Set Up Auto-Tracking',
  },
  {
    id: 'sleep',
    label: 'Sleep',
    icon: 'moon-outline',
    plusColor: PLUS_YELLOW,
    iconColor: PLUS_YELLOW,
    progress: 0,
    subtitle: 'Setup Sleep Goal',
  },
];

const HEADER_PAGE_IDS = ['message', 'plan'];

const HeaderCardDots = React.memo(function HeaderCardDots({ activeIndex }) {
  return (
    <View style={styles.headerCardDots}>
      {HEADER_PAGE_IDS.map((id, index) => (
        <View
          key={id}
          style={[
            styles.headerCardDot,
            index === activeIndex && styles.headerCardDotActive,
          ]}
        />
      ))}
    </View>
  );
});

const CoachMessagePage = React.memo(function CoachMessagePage() {
  return (
    <View style={styles.headerPageInner}>
      <View style={styles.unreadCoachMessageWrap}>
        <Text style={styles.unreadCoachMessageLarge}>You have An</Text>
        <Text style={styles.unreadCoachMessageLarge}>Unread Meassag</Text>
        <Text style={styles.unreadCoachMessageSmall}>From FITNESS Coach</Text>
      </View>
      <View style={styles.readNowBlock}>
        <Pressable
          style={({ pressed }) => [
            styles.readNowButton,
            pressed && styles.readNowButtonPressed,
          ]}
          hitSlop={8}
        >
          <Text style={styles.readNowText}>Read Now</Text>
        </Pressable>
      </View>
      <View style={styles.headerPageDotsSpacer} />
    </View>
  );
});

const WorkoutPlanPage = React.memo(function WorkoutPlanPage() {
  return (
    <View style={styles.headerPageInner}>
      <View style={styles.unreadCoachMessageWrap}>
        <Text style={styles.unreadCoachMessageLarge}>Your Daily</Text>
        <Text style={styles.unreadCoachMessageLarge}>Workout Plan</Text>
        <Text style={styles.unreadCoachMessageSmall}>Assigned by FITNESS Coach</Text>
      </View>
      <View style={styles.readNowBlock}>
        <Pressable
          style={({ pressed }) => [
            styles.readNowButton,
            pressed && styles.readNowButtonPressed,
          ]}
          hitSlop={8}
        >
          <Text style={styles.readNowText}>View Plan</Text>
        </Pressable>
      </View>
      <View style={styles.headerPageDotsSpacer} />
    </View>
  );
});

const HEADER_PAGES = [
  { id: 'message', Component: CoachMessagePage },
  { id: 'plan', Component: WorkoutPlanPage },
];

const HeaderTopCarousel = React.memo(function HeaderTopCarousel() {
  const { width: windowWidth } = useWindowDimensions();
  const listRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const loopPages = useMemo(
    () => [...HEADER_PAGES, HEADER_PAGES[0]],
    [],
  );

  const onScrollEnd = useCallback(
    (event) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / windowWidth);
      if (index === loopPages.length - 1) {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
        setActiveIndex(0);
        return;
      }
      setActiveIndex(index);
    },
    [loopPages.length, windowWidth],
  );

  const renderPage = useCallback(
    ({ item }) => {
      const Page = item.Component;
      return (
        <View style={[styles.headerCarouselPage, { width: windowWidth }]}>
          <Page />
        </View>
      );
    },
    [windowWidth],
  );

  const keyExtractor = useCallback((item, index) => `${item.id}-${index}`, []);

  const getItemLayout = useCallback(
    (_, index) => ({
      length: windowWidth,
      offset: windowWidth * index,
      index,
    }),
    [windowWidth],
  );

  return (
    <View style={styles.headerCarouselWrap}>
      <FlatList
        ref={listRef}
        data={loopPages}
        renderItem={renderPage}
        keyExtractor={keyExtractor}
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        directionalLockEnabled
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={onScrollEnd}
        getItemLayout={getItemLayout}
      />
      <View style={styles.headerCardDotsWrap} pointerEvents="none">
        <HeaderCardDots activeIndex={activeIndex} />
      </View>
    </View>
  );
});

/** First paint: static text + button — no FlatList, no Reanimated. */
const StaticHomeHeader = React.memo(function StaticHomeHeader() {
  return (
    <SafeAreaView style={styles.headerArea} edges={['top']}>
      <CoachMessagePage />
      <View style={styles.headerCardDotsWrapStatic}>
        <HeaderCardDots activeIndex={0} />
      </View>
    </SafeAreaView>
  );
});

const HomeHeader = React.memo(function HomeHeader() {
  return (
    <SafeAreaView style={styles.headerArea} edges={['top']}>
      <HeaderTopCarousel />
    </SafeAreaView>
  );
});

function macroProgressPercent(consumed, targetG) {
  if (!targetG || targetG <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((consumed / targetG) * 100));
}

function calorieProgressPercent(caloriesEaten, dailyCalories) {
  const eaten = Number(caloriesEaten);
  const target = Number(dailyCalories);
  if (!Number.isFinite(target) || target <= 0) {
    return 0;
  }
  if (!Number.isFinite(eaten) || eaten <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((eaten / target) * 100));
}

/** Avoid JS float noise from Firestore increment (e.g. 24.400000000000002 → 24.4). */
function formatMacroGrams(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return '0';
  }
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

const MacroCell = React.memo(function MacroCell({
  label,
  consumedG,
  targetG,
}) {
  const percent = macroProgressPercent(consumedG, targetG);
  return (
    <View style={styles.macroCell}>
      <View style={styles.macroContent}>
        <View style={styles.macroLabelRow}>
          <Text style={styles.macroLabel}>{label}</Text>
          <Text style={styles.macroGrams}>
            {formatMacroGrams(consumedG)}/{formatMacroGrams(targetG)}g
          </Text>
        </View>
        <View style={styles.macroTrack}>
          <View style={[styles.macroFill, { width: `${percent}%` }]} />
        </View>
      </View>
    </View>
  );
});

const FoodIconSlot = React.memo(function FoodIconSlot({
  showRings,
  caloriesEaten = 0,
  dailyCalories = DEFAULT_DAILY_CALORIES,
}) {
  const icon = (
    <View style={styles.iconRingInner}>
      <Ionicons name="restaurant-outline" size={20} color={ACCENT} />
    </View>
  );
  if (!showRings) {
    return icon;
  }
  const progress = calorieProgressPercent(caloriesEaten, dailyCalories);
  return (
    <IconProgressRing size={moderateScale(40)} progress={progress}>
      {icon}
    </IconProgressRing>
  );
});

const TrackFoodCard = React.memo(function TrackFoodCard({
  showRings = true,
  onAddMealPress,
  onCardPress,
  dailyCalories = DEFAULT_DAILY_CALORIES,
  caloriesEaten = 0,
  macroTargets = DEFAULT_MACRO_TARGETS,
  consumedMacros = null,
}) {
  const eaten = consumedMacros ?? {
    proteinG: 0,
    fatG: 0,
    carbsG: 0,
    fiberG: 0,
  };

  const macroRows = [
    {
      label: 'Protein',
      consumedG: eaten.proteinG,
      targetG: macroTargets.proteinG,
    },
    {
      label: 'Fats',
      consumedG: eaten.fatG,
      targetG: macroTargets.fatG,
    },
    {
      label: 'Carbs',
      consumedG: eaten.carbsG,
      targetG: macroTargets.carbsG,
    },
    {
      label: 'Fiber',
      consumedG: eaten.fiberG,
      targetG: macroTargets.fiberG,
    },
  ];

  return (
    <GHPressable
      style={({ pressed }) => [
        styles.trackFoodCard,
        pressed && styles.trackFoodCardPressed,
      ]}
      onPress={onCardPress}
      accessibilityRole="button"
      accessibilityLabel="View all day food eaten"
    >
      <View style={styles.trackFoodHeader}>
        <FoodIconSlot
          showRings={showRings}
          caloriesEaten={caloriesEaten}
          dailyCalories={dailyCalories}
        />
        <View style={styles.trackFoodTitleCol}>
          <Text style={styles.trackFoodTitle}>Track Food</Text>
          <Text style={styles.calEatenSummary}>
            {Math.round(caloriesEaten)} of {dailyCalories} Cal Eaten
          </Text>
        </View>
        <GHPressable
          style={({ pressed }) => [
            styles.addFoodBox,
            pressed && styles.addFoodBoxPressed,
          ]}
          hitSlop={12}
          onPress={(e) => {
            e?.stopPropagation?.();
            onAddMealPress?.();
          }}
        >
          <Ionicons name="add" size={PLUS_ICON_SIZE} color={ACCENT} />
        </GHPressable>
      </View>

      <View style={styles.macroGrid}>
        <View style={styles.macroRow}>
          <MacroCell
            label={macroRows[0].label}
            consumedG={macroRows[0].consumedG}
            targetG={macroRows[0].targetG}
          />
          <MacroCell
            label={macroRows[1].label}
            consumedG={macroRows[1].consumedG}
            targetG={macroRows[1].targetG}
          />
        </View>
        <View style={styles.macroRow}>
          <MacroCell
            label={macroRows[2].label}
            consumedG={macroRows[2].consumedG}
            targetG={macroRows[2].targetG}
          />
          <MacroCell
            label={macroRows[3].label}
            consumedG={macroRows[3].consumedG}
            targetG={macroRows[3].targetG}
          />
        </View>
      </View>
    </GHPressable>
  );
});

const MetricIconSlot = React.memo(function MetricIconSlot({
  icon,
  plusColor,
  iconColor = ACCENT,
  iconRingBackground,
  progress,
  showRings,
}) {
  const iconNode = (
    <View
      style={[
        styles.iconRingInner,
        iconRingBackground != null && {
          backgroundColor: iconRingBackground,
        },
      ]}
    >
      <Ionicons name={icon} size={18} color={iconColor} />
    </View>
  );
  if (!showRings) {
    return iconNode;
  }
  return (
    <IconProgressRing
      size={moderateScale(40)}
      progress={progress}
      progressColor={plusColor}
    >
      {iconNode}
    </IconProgressRing>
  );
});

const HealthMetricRow = React.memo(function HealthMetricRow({
  label,
  icon,
  plusColor,
  iconColor,
  iconRingBackground,
  plusIconColor,
  plusBoxBackground,
  plusBoxBorderColor,
  progress,
  subtitle,
  caption,
  showRings = true,
  onPlusPress,
}) {
  const resolvedIconColor = iconColor ?? plusColor ?? ACCENT;
  const resolvedPlusIconColor = plusIconColor ?? plusColor ?? ACCENT;

  return (
    <View style={styles.healthRow}>
      <MetricIconSlot
        icon={icon}
        plusColor={plusColor}
        iconColor={resolvedIconColor}
        iconRingBackground={iconRingBackground}
        progress={progress}
        showRings={showRings}
      />
      <View style={styles.healthTextCol}>
        <Text style={styles.healthLabel}>{label}</Text>
        {subtitle ? (
          <Text style={styles.healthSubtitle}>{subtitle}</Text>
        ) : null}
        {caption ? (
          <Text style={styles.healthCaption}>{caption}</Text>
        ) : null}
      </View>
      <Pressable
        style={({ pressed }) => [
          styles.addFoodBox,
          plusBoxBackground != null && {
            backgroundColor: plusBoxBackground,
          },
          plusBoxBorderColor != null && {
            borderColor: plusBoxBorderColor,
          },
          pressed && styles.addFoodBoxPressed,
        ]}
        hitSlop={6}
        onPress={onPlusPress}
        disabled={!onPlusPress}
      >
        <Ionicons name="add" size={PLUS_ICON_SIZE} color={resolvedPlusIconColor} />
      </Pressable>
    </View>
  );
});

const HealthMetricsCard = React.memo(function HealthMetricsCard({
  showRings = true,
  goalWeightKg,
  onWeightPlusPress,
  workoutCaloriesBurned = 0,
  workoutBurnGoal,
  onWorkoutPlusPress,
  onWaterPlusPress,
  waterDrink = 0,
  waterGlassGoal = DEFAULT_WATER_GLASS_GOAL,
}) {
  const weightSubtitle = formatWeightGoalSubtitle(goalWeightKg);
  const workoutSubtitle = formatWorkoutGoalSubtitle(
    workoutCaloriesBurned,
    workoutBurnGoal,
  );
  const workoutProgress = workoutBurnProgressPercent(
    workoutCaloriesBurned,
    workoutBurnGoal,
  );
  const waterSubtitle = formatWaterTrackerSubtitle(waterDrink, waterGlassGoal);
  const waterProgress = waterDrinkProgressPercent(waterDrink, waterGlassGoal);

  return (
    <View style={styles.healthCard}>
      {HEALTH_METRICS.map((item) => (
        <HealthMetricRow
          key={item.id}
          label={item.label}
          icon={item.icon}
          plusColor={item.plusColor}
          iconColor={item.iconColor}
          progress={
            item.id === 'workout'
              ? workoutProgress
              : item.id === 'water'
                ? waterProgress
                : item.progress
          }
          subtitle={
            item.id === 'weight'
              ? weightSubtitle
              : item.id === 'workout'
                ? workoutSubtitle
                : item.id === 'water'
                  ? waterSubtitle
                  : item.subtitle
          }
          caption={item.caption}
          showRings={showRings}
          onPlusPress={
            item.id === 'weight'
              ? onWeightPlusPress
              : item.id === 'workout'
                ? onWorkoutPlusPress
                : item.id === 'water'
                  ? onWaterPlusPress
                  : undefined
          }
        />
      ))}
    </View>
  );
});

/** Animated header fade — only after bottom sheet is mounted (cold-start safe). */
const FadingHeaderBackdrop = React.memo(function FadingHeaderBackdrop({
  animatedIndex,
}) {
  const headerFadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      animatedIndex.value,
      [0, 1],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  return (
    <Animated.View
      style={[styles.headerOverlay, headerFadeStyle]}
      pointerEvents="box-none"
    >
      <HomeHeader />
    </Animated.View>
  );
});

const PlainHeaderOverlay = React.memo(function PlainHeaderOverlay() {
  return (
    <View style={styles.headerOverlay} pointerEvents="box-none">
      <HomeHeader />
    </View>
  );
});

const TrackerSheetPlaceholder = React.memo(function TrackerSheetPlaceholder({
  showCards,
}) {
  const { height: windowHeight } = useWindowDimensions();
  const { contentBottom } = useLayoutInsets();
  const sceneHeight = Math.max(
    windowHeight - contentBottom,
    MIN_SHEET_LAYOUT_HEIGHT,
  );
  const collapsedHeight = getCollapsedSheetHeight(sceneHeight);

  return (
    <View style={[styles.sheetPlaceholder, { height: collapsedHeight }]}>
      <View style={styles.sheetPlaceholderHandle} />
      <View style={styles.sheetPlaceholderTitle} />
      {showCards ? (
        <>
          <View style={styles.sheetPlaceholderCard} />
          <View style={styles.sheetPlaceholderCardShort} />
        </>
      ) : null}
    </View>
  );
});

const TrackerCardsSkeleton = React.memo(function TrackerCardsSkeleton() {
  return (
    <View style={styles.sheetSkeletonContent}>
      <View style={styles.sheetPlaceholderCard} />
      <View style={styles.sheetPlaceholderCardShort} />
    </View>
  );
});

/** Blocks stray taps while Home hydrates — not a spinner. */
const HomeHydrationOverlay = React.memo(function HomeHydrationOverlay({
  visible,
}) {
  if (!visible) {
    return null;
  }
  return <View style={styles.hydrationOverlay} pointerEvents="auto" />;
});

const HomeBottomSheet = React.memo(function HomeBottomSheet({
  animatedIndex,
  showCards,
  showRings,
  sheetGesturesEnabled,
  onAddMealPress,
  onCardPress,
  goalWeightKg,
  onWeightPlusPress,
  workoutCaloriesBurned,
  workoutBurnGoal,
  onWorkoutPlusPress,
  onWaterPlusPress,
  waterDrink,
  waterGlassGoal,
  dailyCalories,
  caloriesEaten = 0,
  consumedMacros = null,
  macroTargets = DEFAULT_MACRO_TARGETS,
}) {
  const bottomSheetRef = useRef(null);
  const { height: windowHeight } = useWindowDimensions();
  const { contentBottom } = useLayoutInsets();
  const sceneHeight = Math.max(
    windowHeight - contentBottom,
    MIN_SHEET_LAYOUT_HEIGHT,
  );

  const layoutReady = windowHeight > 0;
  const snapPoints = useMemo(
    () => getSafeSnapPoints(sceneHeight),
    [sceneHeight],
  );

  const snapSheetOpen = useCallback(() => {
    if (!layoutReady) {
      return;
    }
    animatedIndex.value = 0;
    bottomSheetRef.current?.snapToIndex(0);
  }, [animatedIndex, layoutReady]);

  const handleSheetChange = useCallback(
    (index) => {
      if (index < 0) {
        snapSheetOpen();
      }
    },
    [snapSheetOpen],
  );

  useFocusEffect(
    useCallback(() => {
      const frameId = requestAnimationFrame(() => {
        snapSheetOpen();
      });
      return () => cancelAnimationFrame(frameId);
    }, [snapSheetOpen]),
  );

  useEffect(() => {
    if (!layoutReady) {
      return undefined;
    }
    const frameId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        snapSheetOpen();
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [layoutReady, snapPoints, snapSheetOpen]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        requestAnimationFrame(() => {
          snapSheetOpen();
        });
      }
    });
    return () => subscription.remove();
  }, [snapSheetOpen]);

  if (!layoutReady) {
    return <TrackerSheetPlaceholder showCards={showCards} />;
  }

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      animatedIndex={animatedIndex}
      animateOnMount
      enableDynamicSizing={false}
      enablePanDownToClose={false}
      enableOverDrag={false}
      enableContentPanningGesture={sheetGesturesEnabled}
      enableHandlePanningGesture={sheetGesturesEnabled}
      activeOffsetY={[-4, 4]}
      failOffsetY={[-18, 18]}
      failOffsetX={[-30, 30]}
      onChange={handleSheetChange}
      backgroundStyle={styles.sheetBackground}
      handleIndicatorStyle={styles.sheetHandle}
    >
      <BottomSheetScrollView
        contentContainerStyle={[
          styles.sheetScrollContent,
          { paddingBottom: Spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={Platform.OS === 'android'}
        overScrollMode="never"
      >
        <Text style={styles.sheetTitle}>Your Trackers</Text>

        {showCards ? (
          <>
            <TrackFoodCard
              showRings={showRings}
              onAddMealPress={onAddMealPress}
              onCardPress={onCardPress}
              dailyCalories={dailyCalories}
              caloriesEaten={caloriesEaten}
              consumedMacros={consumedMacros}
              macroTargets={macroTargets}
            />
            <HealthMetricsCard
              showRings={showRings}
              goalWeightKg={goalWeightKg}
              onWeightPlusPress={onWeightPlusPress}
              workoutCaloriesBurned={workoutCaloriesBurned}
              workoutBurnGoal={workoutBurnGoal}
              onWorkoutPlusPress={onWorkoutPlusPress}
              onWaterPlusPress={onWaterPlusPress}
              waterDrink={waterDrink}
              waterGlassGoal={waterGlassGoal}
            />
          </>
        ) : (
          <TrackerCardsSkeleton />
        )}

        <View style={styles.sheetFooterSpace} />
      </BottomSheetScrollView>
    </BottomSheet>
  );
});

function HomeScreen() {
  const navigation = useNavigation();
  const animatedIndex = useSharedValue(0);
  const mealTrackSheetRef = useRef(null);
  const mount = useHomeProgressiveMount(true);
  const {
    setInteractionsEnabled,
    dailyCalories,
    macroTargets,
    mealCalorieTargets,
    setNutritionTargets,
  } = useHomeBootstrap();
  const [caloriesEaten, setCaloriesEaten] = useState(0);
  const [consumedMacros, setConsumedMacros] = useState(null);
  const [mealCaloriesEaten, setMealCaloriesEaten] = useState(
    EMPTY_MEAL_CALORIES_EATEN,
  );
  const [goalWeightKg, setGoalWeightKg] = useState(null);
  const [workoutCaloriesBurned, setWorkoutCaloriesBurned] = useState(0);
  const [workoutBurnGoal, setWorkoutBurnGoal] = useState(null);
  const [waterDrink, setWaterDrink] = useState(0);

  const refreshDailyTrack = useCallback(() => {
    loadDailyTrackToday()
      .then((track) => {
        if (!track) {
          setWaterDrink(0);
          return;
        }
        setCaloriesEaten(track.caloriesEaten ?? 0);
        setConsumedMacros(track.consumedMacros ?? null);
        setMealCaloriesEaten(
          track.mealCaloriesEaten ?? EMPTY_MEAL_CALORIES_EATEN,
        );
        setWaterDrink(track.waterDrink ?? 0);
      })
      .catch(() => {});
  }, []);

  const openMealTrackSheet = useCallback(() => {
    refreshDailyTrack();
    mealTrackSheetRef.current?.present();
  }, [refreshDailyTrack]);

  const openAllDayFoodEaten = useCallback(() => {
    navigation.navigate(HOME_STACK_ROUTES.ALL_DAY_FOOD_EATEN);
  }, [navigation]);

  const openAddScreen = useCallback(() => {
    navigation.getParent()?.navigate(TAB_ROUTES.ADD);
  }, [navigation]);

  const refreshProfileGoal = useCallback(() => {
    loadGoalWeightKgFromFirestore()
      .then((kg) => {
        setGoalWeightKg(kg);
      })
      .catch(() => {});
  }, []);

  const openTrainingScreen = useCallback(() => {
    navigation.getParent()?.navigate(TAB_ROUTES.TRAINING);
  }, [navigation]);

  const openWaterTracker = useCallback(() => {
    navigation.navigate(HOME_STACK_ROUTES.WATER_TRACKER);
  }, [navigation]);

  const refreshWorkoutTracker = useCallback(() => {
    Promise.all([
      loadUserProfileFromFirestore(),
      loadTodayWorkoutCaloriesBurned(),
    ])
      .then(([medical, burned]) => {
        setWorkoutCaloriesBurned(burned);
        setWorkoutBurnGoal(calculateWorkoutBurnGoalFromMedical(medical));
      })
      .catch(() => {});
  }, []);

  const handleMealAddPress = useCallback(
    (meal) => {
      mealTrackSheetRef.current?.dismiss();
      navigation.navigate(HOME_STACK_ROUTES.MEAL_FOOD_SEARCH, {
        mealId: meal.id,
        mealLabel: meal.label,
        goalCalories: meal.goal,
      });
    },
    [navigation],
  );

  useEffect(() => {
    setInteractionsEnabled(mount.interactions);
  }, [mount.interactions, setInteractionsEnabled]);

  useFocusEffect(
    useCallback(() => {
      refreshDailyTrack();
      refreshProfileGoal();
      refreshWorkoutTracker();
      return () => setInteractionsEnabled(true);
    }, [
      refreshDailyTrack,
      refreshProfileGoal,
      refreshWorkoutTracker,
      setInteractionsEnabled,
    ]),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshDailyTrack();
        refreshWorkoutTracker();
      }
    });
    return () => subscription.remove();
  }, [refreshDailyTrack, refreshWorkoutTracker]);

  useEffect(() => {
    let cancelled = false;

    loadUserProfileFromFirestore()
      .then((medical) => {
        if (cancelled || !medical) {
          return;
        }
        setGoalWeightKg(medical.goalWeightKg ?? null);
        setWorkoutBurnGoal(calculateWorkoutBurnGoalFromMedical(medical));
        if (medical.hasSavedPlan && medical.dailyCalories != null) {
          setNutritionTargets({
            dailyCalories: medical.dailyCalories,
            weightKg: medical.weightKg,
            macroTargets: medical.macroTargets,
            mealCalorieTargets: medical.mealCalorieTargets,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [setNutritionTargets]);

  const headerLayer = mount.carousel ? (
    mount.sheet ? (
      <FadingHeaderBackdrop animatedIndex={animatedIndex} />
    ) : (
      <PlainHeaderOverlay />
    )
  ) : (
    <StaticHomeHeader />
  );

  return (
    <View style={styles.root} collapsable={false}>
      <HomeBottomSheet
        animatedIndex={animatedIndex}
        showCards={mount.cards}
        showRings={mount.rings}
        sheetGesturesEnabled={mount.sheet}
        onAddMealPress={openMealTrackSheet}
        onCardPress={openAllDayFoodEaten}
        goalWeightKg={goalWeightKg}
        onWeightPlusPress={openAddScreen}
        workoutCaloriesBurned={workoutCaloriesBurned}
        workoutBurnGoal={workoutBurnGoal}
        onWorkoutPlusPress={openTrainingScreen}
        onWaterPlusPress={openWaterTracker}
        waterDrink={waterDrink}
        waterGlassGoal={DEFAULT_WATER_GLASS_GOAL}
        dailyCalories={dailyCalories}
        caloriesEaten={caloriesEaten}
        consumedMacros={consumedMacros}
        macroTargets={macroTargets}
      />

      <MealTrackSheet
        ref={mealTrackSheetRef}
        mealCalorieTargets={mealCalorieTargets}
        mealCaloriesEaten={mealCaloriesEaten}
        onMealAddPress={handleMealAddPress}
      />

      {headerLayer}

      <HomeHydrationOverlay visible={!mount.interactions} />
    </View>
  );
}

export default React.memo(HomeScreen);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  hydrationOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
    zIndex: 20,
  },
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerArea: {
    paddingBottom: Spacing.md,
  },
  headerCarouselWrap: {
    width: '100%',
    position: 'relative',
    zIndex: 1,
  },
  headerCardDotsWrap: {
    position: 'absolute',
    left: Spacing.screen,
    bottom: 0,
  },
  headerCardDotsWrapStatic: {
    paddingHorizontal: Spacing.screen,
    marginTop: Spacing.sm,
    alignItems: 'flex-start',
  },
  headerPageDotsSpacer: {
    height: moderateScale(6) + Spacing.xl,
  },
  headerCarouselPage: {
    flexShrink: 0,
  },
  headerPageInner: {
    paddingHorizontal: Spacing.screen,
    alignItems: 'flex-start',
  },
  headerCardDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  headerCardDot: {
    width: moderateScale(6),
    height: moderateScale(6),
    borderRadius: moderateScale(3),
    backgroundColor: '#3f3f3f',
  },
  headerCardDotActive: {
    backgroundColor: ACCENT,
    width: moderateScale(16),
  },
  unreadCoachMessageWrap: {
    marginTop: Spacing.xl,
  },
  unreadCoachMessageLarge: {
    color: '#ffffff',
    fontSize: fontSize['3xl'],
    fontFamily: Fonts.semiBold,
    lineHeight: moderateScale(28),
    textAlign: 'left',
  },
  unreadCoachMessageSmall: {
    marginTop: Spacing.xxs,
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(18),
    textAlign: 'left',
  },
  readNowBlock: {
    marginTop: Spacing['4xl'],
    alignSelf: 'flex-start',
    alignItems: 'center',
  },
  readNowButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
  },
  readNowButtonPressed: {
    opacity: 0.85,
  },
  readNowText: {
    color: '#000000',
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    letterSpacing: 0.3,
  },
  sheetBackground: {
    backgroundColor: Colors.trackerCard,
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    borderWidth: 1,
    borderColor: '#252525',
  },
  sheetHandle: {
    backgroundColor: '#4b5563',
    width: moderateScale(40),
    height: moderateScale(4),
  },
  sheetScrollContent: {
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.xs,
  },
  sheetTitle: {
    color: '#fff',
    fontSize: fontSize['2xl'],
    fontFamily: fontFamily.medium,
    marginBottom: Spacing.xl,
  },
  sheetPlaceholder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.backgroundCard,
    borderTopLeftRadius: Radius['2xl'],
    borderTopRightRadius: Radius['2xl'],
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.md,
  },
  sheetPlaceholderHandle: {
    alignSelf: 'center',
    width: moderateScale(40),
    height: moderateScale(4),
    borderRadius: moderateScale(2),
    backgroundColor: '#4b5563',
    marginBottom: Spacing.lg,
  },
  sheetPlaceholderTitle: {
    width: moderateScale(140),
    height: moderateScale(18),
    borderRadius: Radius.sm,
    backgroundColor: '#252525',
    marginBottom: Spacing.xl,
  },
  sheetPlaceholderCard: {
    height: moderateScale(120),
    borderRadius: Radius.lg,
    backgroundColor: Colors.trackerCardInner,
    marginBottom: Spacing.lg,
  },
  sheetPlaceholderCardShort: {
    height: moderateScale(88),
    borderRadius: Radius.lg,
    backgroundColor: Colors.trackerCardInner,
  },
  sheetSkeletonContent: {
    gap: Spacing.lg,
  },
  trackFoodCard: {
    backgroundColor: Colors.trackerCardInner,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  trackFoodCardPressed: {
    opacity: 0.92,
  },
  trackFoodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconRingInner: {
    width: moderateScale(32),
    height: moderateScale(32),
    borderRadius: moderateScale(16),
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackFoodTitleCol: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  trackFoodTitle: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontFamily: fontFamily.medium,
  },
  calEatenSummary: {
    marginTop: Spacing.xxs,
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  addFoodBox: {
    width: PLUS_BOX_SIZE,
    height: PLUS_BOX_SIZE,
    borderRadius: Radius.sm,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  addFoodBoxPressed: {
    opacity: 0.8,
  },
  macroGrid: {
    marginTop: Spacing.xl,
    gap: Spacing['3xl'],
  },
  macroRow: {
    flexDirection: 'row',
    gap: Spacing['3xl'],
  },
  macroCell: {
    flex: 1,
  },
  macroContent: {
    width: '88%',
  },
  macroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  macroLabel: {
    color: '#e5e7eb',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    flexShrink: 1,
  },
  macroGrams: {
    color: ACCENT,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
    marginLeft: Spacing.sm,
  },
  macroTrack: {
    width: '100%',
    height: moderateScale(6),
    borderRadius: moderateScale(3),
    backgroundColor: Colors.trackerCardRaised,
    overflow: 'hidden',
  },
  macroFill: {
    height: '100%',
    borderRadius: moderateScale(3),
    backgroundColor: ACCENT,
  },
  healthCard: {
    backgroundColor: Colors.trackerCardInner,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.lg,
  },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  healthTextCol: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  healthLabel: {
    color: '#fff',
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  healthSubtitle: {
    marginTop: Spacing.xxs,
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
  },
  healthCaption: {
    marginTop: Spacing.xxs,
    color: '#6b7280',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
  },
  sheetFooterSpace: {
    height: Spacing.sm,
  },
});
