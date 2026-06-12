import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import Animated, { FadeOutUp, LinearTransition } from 'react-native-reanimated';
import Ionicons from 'react-native-vector-icons/Ionicons';
import IconProgressRing from '../components/IconProgressRing';
import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import {
  EMPTY_MEAL_CALORIES_EATEN,
  deleteFoodLogEntry,
  groupFoodLogsByMealType,
  loadDailyTrackToday,
  loadTodayFoodLogs,
} from '../firebase/dailyTrackFirestore';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { HOME_STACK_ROUTES } from '../navigation/routeNames';
import { Radius, Spacing } from '../theme/spacing';
import { fontFamily, fontSize } from '../theme/typography';
import { moderateScale, verticalScale } from '../utils/scaling';

const BACK_ICON_SIZE = moderateScale(24);
const PLUS_ICON_SIZE = moderateScale(11);
const PLUS_BOX_SIZE = moderateScale(26);
import { Colors, PrimarySurface } from '../theme/colors';

const ACCENT = Colors.primary;
const PAGE_PADDING = Spacing.sm;
const SUMMARY_RING_SIZE = moderateScale(44);
const SUMMARY_ICON_SIZE = moderateScale(32);
const SUMMARY_ICON_INNER = moderateScale(18);
const MEAL_HINT_MIN_HEIGHT = verticalScale(88);
const SWIPE_DELETE_WIDTH = moderateScale(80);
const SWIPE_HINT_ICON_SIZE = moderateScale(14);

const MEAL_GOAL_KEY_BY_MEAL_TYPE = {
  breakfast: 'breakfast',
  morning_snack: 'morningSnack',
  lunch: 'lunch',
  evening_snack: 'eveningSnack',
  dinner: 'dinner',
};

const FOOD_ROW_LAYOUT = LinearTransition.springify()
  .damping(20)
  .stiffness(140);
const FOOD_ROW_EXIT = FadeOutUp.duration(280);

const MEAL_ROWS = [
  { id: 'breakfast', label: 'Breakfast', goalKey: 'breakfast' },
  { id: 'morning_snack', label: 'Morning Snack', goalKey: 'morningSnack' },
  { id: 'lunch', label: 'Lunch', goalKey: 'lunch' },
  { id: 'evening_snack', label: 'Evening Snack', goalKey: 'eveningSnack' },
  { id: 'dinner', label: 'Dinner', goalKey: 'dinner' },
];

const MEAL_EMPTY_HINT = {
  breakfast: 'ALL YOU NEED IS SOME BREAKFAST',
  morningSnack: 'ALL YOU NEED IS A MORNING SNACK',
  lunch: 'ALL YOU NEED IS SOME LUNCH',
  eveningSnack: 'ALL YOU NEED IS AN EVENING SNACK',
  dinner: 'ALL YOU NEED IS SOME DINNER',
};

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

const TodayTotalCard = React.memo(function TodayTotalCard({
  caloriesEaten,
  dailyCalories,
}) {
  const progress = calorieProgressPercent(caloriesEaten, dailyCalories);
  const eaten = Math.round(caloriesEaten);

  return (
    <View style={styles.summaryCard}>
      <View style={styles.summaryRow}>
        <IconProgressRing size={SUMMARY_RING_SIZE} progress={progress}>
          <View style={styles.summaryIconInner}>
            <Ionicons
              name="restaurant-outline"
              size={SUMMARY_ICON_INNER}
              color={ACCENT}
            />
          </View>
        </IconProgressRing>

        <View style={styles.summaryTextCol}>
          <Text style={styles.summaryCalories}>
            {eaten}{' '}
            <Text style={styles.summaryCaloriesMuted}>of {dailyCalories}</Text>
          </Text>
        </View>

        <View style={styles.summaryChartIcon}>
          <Ionicons
            name="stats-chart-outline"
            size={moderateScale(16)}
            color={ACCENT}
          />
        </View>
      </View>
    </View>
  );
});

function formatFoodQuantity(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    return '1';
  }
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

const FoodLogRow = React.memo(function FoodLogRow({
  food,
  onDelete,
  onSwipeableWillOpen,
}) {
  const swipeRef = useRef(null);

  const renderRightActions = useCallback(
    () => (
      <Pressable
        style={({ pressed }) => [
          styles.swipeDeleteAction,
          pressed && styles.swipeDeleteActionPressed,
        ]}
        onPress={() => {
          swipeRef.current?.close();
          onDelete(food);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${food.foodName}`}
      >
        <Ionicons
          name="trash-outline"
          size={moderateScale(20)}
          color="#ffffff"
        />
        <Text style={styles.swipeDeleteLabel}>Delete</Text>
      </Pressable>
    ),
    [food, onDelete],
  );

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      overshootRight={false}
      friction={2}
      rightThreshold={SWIPE_DELETE_WIDTH / 2}
      onSwipeableWillOpen={() => onSwipeableWillOpen?.(swipeRef.current)}
    >
      <View style={styles.mealFoodCard}>
        <View style={styles.mealFoodRow}>
          <View style={styles.mealFoodLeft}>
            <Text style={styles.mealFoodName} numberOfLines={1}>
              {food.foodName}
            </Text>
            <Text style={styles.mealFoodQuantity} numberOfLines={2}>
              {food.servingSize
                ? food.servingSize
                : `Qty: ${formatFoodQuantity(food.quantity)}`}
            </Text>
          </View>
          <View style={styles.mealFoodCenter} pointerEvents="none">
            <Ionicons
              name="chevron-back"
              size={SWIPE_HINT_ICON_SIZE}
              color="#6b7280"
            />
            <Text style={styles.mealFoodSwipeHintText} numberOfLines={1}>
              Swipe left to delete
            </Text>
          </View>
          <Text style={styles.mealFoodCal}>{Math.round(food.calories)} Cal</Text>
        </View>
      </View>
    </Swipeable>
  );
});

const MealSection = React.memo(function MealSection({
  label,
  eaten,
  goal,
  emptyHint,
  foods = [],
  onDeleteFood,
  onSwipeableWillOpen,
  onAddPress,
}) {
  const hasEaten = eaten > 0 || foods.length > 0;

  return (
    <View style={styles.mealSection}>
      <View style={styles.mealHeaderRow}>
        <Text style={styles.mealHeaderLabel}>{label}</Text>
        <Text style={styles.mealHeaderCal}>
          {Math.round(eaten)} of {Math.round(goal)}
        </Text>
        <Pressable
          style={({ pressed }) => [
            styles.mealAddBox,
            pressed && styles.mealAddBoxPressed,
          ]}
          hitSlop={6}
          onPress={onAddPress}
          accessibilityRole="button"
          accessibilityLabel={`Add food for ${label}`}
        >
          <Ionicons name="add" size={PLUS_ICON_SIZE} color={ACCENT} />
        </Pressable>
      </View>

      <View
        style={[
          styles.mealHintCard,
          foods.length > 0 && styles.mealHintCardWithList,
        ]}
      >
        {!hasEaten ? (
          <Text style={styles.mealHintText}>{emptyHint}</Text>
        ) : foods.length > 0 ? (
          <View style={styles.mealFoodList}>
            {foods.map((food, index) => (
              <Animated.View
                key={food.id}
                layout={FOOD_ROW_LAYOUT}
                exiting={FOOD_ROW_EXIT}
                style={[
                  styles.mealFoodItemWrap,
                  index === foods.length - 1 && styles.mealFoodItemWrapLast,
                ]}
              >
                <FoodLogRow
                  food={food}
                  onDelete={onDeleteFood}
                  onSwipeableWillOpen={onSwipeableWillOpen}
                />
              </Animated.View>
            ))}
          </View>
        ) : (
          <Text style={styles.mealHintText}>
            {Math.round(eaten)} Cal eaten for {label.toLowerCase()}
          </Text>
        )}
      </View>
    </View>
  );
});

export default function AllDayFoodEatenScreen() {
  const navigation = useNavigation();
  const { dailyCalories, mealCalorieTargets } = useHomeBootstrap();
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
  const [loading, setLoading] = useState(true);
  const [caloriesEaten, setCaloriesEaten] = useState(0);
  const [mealCaloriesEaten, setMealCaloriesEaten] = useState(
    EMPTY_MEAL_CALORIES_EATEN,
  );
  const [consumedMacros, setConsumedMacros] = useState(null);
  const [foodLogsByMeal, setFoodLogsByMeal] = useState({});
  const openSwipeRef = useRef(null);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      const [track, foodLogs] = await Promise.all([
        loadDailyTrackToday(),
        loadTodayFoodLogs(),
      ]);
      setCaloriesEaten(track?.caloriesEaten ?? 0);
      setMealCaloriesEaten(track?.mealCaloriesEaten ?? EMPTY_MEAL_CALORIES_EATEN);
      setConsumedMacros(track?.consumedMacros ?? null);
      setFoodLogsByMeal(groupFoodLogsByMealType(foodLogs));
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const handleSwipeableWillOpen = useCallback((swipeable) => {
    if (openSwipeRef.current && openSwipeRef.current !== swipeable) {
      openSwipeRef.current.close();
    }
    openSwipeRef.current = swipeable;
  }, []);

  const handleDeleteFood = useCallback(
    async (food) => {
      const mealType = food.mealType || 'other';
      const goalKey = MEAL_GOAL_KEY_BY_MEAL_TYPE[mealType];

      openSwipeRef.current = null;

      setFoodLogsByMeal((prev) => {
        const list = prev[mealType] ?? [];
        return {
          ...prev,
          [mealType]: list.filter((item) => item.id !== food.id),
        };
      });
      setCaloriesEaten((prev) => Math.max(0, prev - food.calories));
      if (goalKey) {
        setMealCaloriesEaten((prev) => ({
          ...prev,
          [goalKey]: Math.max(0, (prev[goalKey] ?? 0) - food.calories),
        }));
      }
      setConsumedMacros((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          proteinG: Math.max(0, prev.proteinG - food.protein),
          fatG: Math.max(0, prev.fatG - food.fat),
          carbsG: Math.max(0, prev.carbsG - food.carbs),
          fiberG: Math.max(0, prev.fiberG - food.fiber),
        };
      });

      try {
        await deleteFoodLogEntry(food.id);
      } catch (e) {
        await loadData({ silent: true });
        Alert.alert(
          'Could not delete',
          e?.message || 'Something went wrong. Try again.',
        );
      }
    },
    [loadData],
  );

  const handleMealAddPress = useCallback(
    (meal) => {
      navigation.navigate(HOME_STACK_ROUTES.MEAL_FOOD_SEARCH, {
        mealId: meal.id,
        mealLabel: meal.label,
        goalCalories: meal.goal,
      });
    },
    [navigation],
  );

  return (
    <View style={styles.container}>
      <View style={[styles.headerSection, { paddingTop: contentTop }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={BACK_ICON_SIZE} color="#ffffff" />
          </Pressable>
          <Text style={styles.screenTitle}>All day Food eaten</Text>
          <View style={styles.headerSideSpacer} />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: contentBottom + Spacing.xl },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <TodayTotalCard
            caloriesEaten={caloriesEaten}
            dailyCalories={dailyCalories}
          />

          {MEAL_ROWS.map((meal) => {
            const eaten = mealCaloriesEaten[meal.goalKey] ?? 0;
            const goal = mealCalorieTargets?.[meal.goalKey] ?? 0;

            return (
              <MealSection
                key={meal.id}
                label={meal.label}
                eaten={eaten}
                goal={goal}
                emptyHint={MEAL_EMPTY_HINT[meal.goalKey]}
                foods={foodLogsByMeal[meal.id] ?? []}
                onDeleteFood={handleDeleteFood}
                onSwipeableWillOpen={handleSwipeableWillOpen}
                onAddPress={() =>
                  handleMealAddPress({
                    id: meal.id,
                    label: meal.label,
                    goal,
                  })
                }
              />
            );
          })}

        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  headerSection: {
    paddingHorizontal: PAGE_PADDING,
    paddingBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: moderateScale(40),
    height: moderateScale(40),
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  headerSideSpacer: {
    width: moderateScale(40),
  },
  screenTitle: {
    flex: 1,
    color: '#ffffff',
    fontSize: fontSize['2xl'],
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(24),
    textAlign: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: PAGE_PADDING,
  },
  summaryCard: {
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderWidth: moderateScale(1),
    borderColor: Colors.borderSubtle,
    marginBottom: Spacing.xl,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  summaryIconInner: {
    width: SUMMARY_ICON_SIZE,
    height: SUMMARY_ICON_SIZE,
    borderRadius: SUMMARY_ICON_SIZE / 2,
    backgroundColor: PrimarySurface.fill12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  summaryCalories: {
    color: '#ffffff',
    fontSize: fontSize.xl,
    fontFamily: fontFamily.semibold,
    lineHeight: moderateScale(22),
  },
  summaryCaloriesMuted: {
    color: '#9ca3af',
    fontSize: fontSize.lg,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(18),
  },
  summaryChartIcon: {
    width: SUMMARY_ICON_SIZE,
    height: SUMMARY_ICON_SIZE,
    borderRadius: SUMMARY_ICON_SIZE / 2,
    backgroundColor: PrimarySurface.fill12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealSection: {
    marginBottom: Spacing.xl,
  },
  mealHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  mealHeaderLabel: {
    flex: 1,
    color: '#ffffff',
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(18),
  },
  mealHeaderCal: {
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    marginRight: Spacing.md,
    lineHeight: moderateScale(16),
  },
  mealAddBox: {
    width: PLUS_BOX_SIZE,
    height: PLUS_BOX_SIZE,
    borderRadius: Radius.sm,
    backgroundColor: PrimarySurface.fill12,
    borderWidth: moderateScale(1),
    borderColor: PrimarySurface.border35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealAddBoxPressed: {
    opacity: 0.8,
  },
  mealHintCard: {
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.lg,
    borderWidth: moderateScale(1),
    borderColor: Colors.borderSubtle,
    minHeight: MEAL_HINT_MIN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  mealHintCardWithList: {
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    minHeight: 0,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  mealHintText: {
    color: '#6b7280',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
    textAlign: 'center',
    letterSpacing: moderateScale(0.3),
    lineHeight: moderateScale(18),
  },
  mealFoodList: {
    width: '100%',
    overflow: 'hidden',
  },
  mealFoodItemWrap: {
    marginBottom: Spacing.sm,
  },
  mealFoodItemWrapLast: {
    marginBottom: 0,
  },
  mealFoodCard: {
    backgroundColor: Colors.trackerCardInner,
    borderRadius: Radius.md,
    overflow: 'hidden',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  mealFoodRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mealFoodLeft: {
    width: '32%',
    minWidth: 0,
    paddingRight: Spacing.xxs,
  },
  mealFoodCenter: {
    width: '36%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xxs,
    paddingHorizontal: Spacing.xxs,
  },
  mealFoodSwipeHintText: {
    color: '#6b7280',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(14),
    flexShrink: 1,
    textAlign: 'center',
  },
  swipeDeleteAction: {
    width: SWIPE_DELETE_WIDTH,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    marginLeft: Spacing.xs,
    gap: Spacing.xxs,
  },
  swipeDeleteActionPressed: {
    backgroundColor: '#b91c1c',
  },
  swipeDeleteLabel: {
    color: '#ffffff',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(14),
  },
  mealFoodName: {
    color: '#ffffff',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(16),
  },
  mealFoodQuantity: {
    marginTop: Spacing.xxs,
    color: '#6b7280',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(14),
  },
  mealFoodCal: {
    width: '32%',
    color: ACCENT,
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(16),
    textAlign: 'right',
  },
});
