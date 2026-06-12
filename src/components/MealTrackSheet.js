import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  useBottomSheetTimingConfigs,
} from '@gorhom/bottom-sheet';
import React, { useCallback, useMemo } from 'react';
import { Easing } from 'react-native-reanimated';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { fontFamily, fontSize } from '../theme/typography';
import { Radius, Spacing } from '../theme/spacing';
import { DEFAULT_MEAL_CALORIE_TARGETS } from '../context/HomeBootstrapContext';
import { EMPTY_MEAL_CALORIES_EATEN } from '../firebase/dailyTrackFirestore';
import { moderateScale } from '../utils/scaling';

import { Colors, PrimarySurface } from '../theme/colors';

const ACCENT = Colors.primary;
const PLUS_ICON_SIZE = moderateScale(11);
const PLUS_BOX_SIZE = moderateScale(26);
const SHEET_HEIGHT_RATIO = 0.4;
const SHEET_ANIMATION_DURATION_MS = 480;

const MEAL_ROWS = [
  { id: 'breakfast', label: 'Breakfast', goalKey: 'breakfast' },
  { id: 'morning_snack', label: 'Morning Snack', goalKey: 'morningSnack' },
  { id: 'lunch', label: 'Lunch', goalKey: 'lunch' },
  { id: 'evening_snack', label: 'Evening Snack', goalKey: 'eveningSnack' },
  { id: 'dinner', label: 'Dinner', goalKey: 'dinner' },
];

function buildMealRows(mealCalorieTargets, mealCaloriesEaten) {
  const targets = mealCalorieTargets ?? DEFAULT_MEAL_CALORIE_TARGETS;
  const eaten = mealCaloriesEaten ?? EMPTY_MEAL_CALORIES_EATEN;

  return MEAL_ROWS.map((row) => {
    const current = eaten[row.goalKey] ?? 0;
    return {
      id: row.id,
      label: row.label,
      current: Math.round(current),
      goal: targets[row.goalKey] ?? 0,
    };
  });
}

const MealTrackRow = React.memo(function MealTrackRow({
  label,
  current,
  goal,
  onAddPress,
}) {
  return (
    <View style={styles.mealRow}>
      <Text style={styles.mealLabel}>{label}</Text>
      <Text style={styles.mealCal}>
        {current}/{goal} Cal
      </Text>
      <Pressable
        style={({ pressed }) => [
          styles.mealAddBox,
          pressed && styles.mealAddBoxPressed,
        ]}
        hitSlop={6}
        onPress={onAddPress}
      >
        <Ionicons name="add" size={PLUS_ICON_SIZE} color={ACCENT} />
      </Pressable>
    </View>
  );
});

const MealTrackSheet = React.memo(
  React.forwardRef(function MealTrackSheet(
    { mealCalorieTargets, mealCaloriesEaten, onMealAddPress },
    ref,
  ) {
    const { height: screenHeight } = useWindowDimensions();
    const { contentBottom } = useLayoutInsets();

    const meals = useMemo(
      () => buildMealRows(mealCalorieTargets, mealCaloriesEaten),
      [mealCalorieTargets, mealCaloriesEaten],
    );

    const snapPoints = useMemo(
      () => [Math.round(screenHeight * SHEET_HEIGHT_RATIO)],
      [screenHeight],
    );

    const animationConfigs = useBottomSheetTimingConfigs({
      duration: SHEET_ANIMATION_DURATION_MS,
      easing: Easing.out(Easing.cubic),
    });

    const renderBackdrop = useCallback(
      (backdropProps) => (
        <BottomSheetBackdrop
          {...backdropProps}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.55}
          pressBehavior="close"
        />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        bottomInset={contentBottom}
        stackBehavior="push"
        animationConfigs={animationConfigs}
        animateOnMount
        enablePanDownToClose
        enableContentPanningGesture={false}
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandle}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>
            Select a meal You Would Like to Track
          </Text>

          <View style={styles.mealList}>
            {meals.map((meal) => (
              <MealTrackRow
                key={meal.id}
                label={meal.label}
                current={meal.current}
                goal={meal.goal}
                onAddPress={() => onMealAddPress?.(meal)}
              />
            ))}
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  }),
);

export default MealTrackSheet;

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: '#121212',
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
  sheetContent: {
    flex: 1,
    paddingHorizontal: Spacing.screen,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.lg,
  },
  sheetTitle: {
    color: '#ffffff',
    fontSize: fontSize.lg,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(22),
    marginBottom: Spacing['3xl'],
  },
  mealList: {
    gap: Spacing.xl,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mealLabel: {
    flex: 1,
    color: '#ffffff',
    fontSize: fontSize.md,
    fontFamily: fontFamily.regular,
  },
  mealCal: {
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    marginRight: Spacing.md,
  },
  mealAddBox: {
    width: PLUS_BOX_SIZE,
    height: PLUS_BOX_SIZE,
    borderRadius: Radius.sm,
    backgroundColor: PrimarySurface.fill12,
    borderWidth: 1,
    borderColor: PrimarySurface.border35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealAddBoxPressed: {
    opacity: 0.8,
  },
});
