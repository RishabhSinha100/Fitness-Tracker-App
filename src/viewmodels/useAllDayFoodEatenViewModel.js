import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import {
  EMPTY_MEAL_CALORIES_EATEN,
  deleteFoodLogEntry,
  groupFoodLogsByMealType,
  loadDailyTrackToday,
  loadTodayFoodLogs,
} from '../firebase/dailyTrackFirestore';
import { HOME_STACK_ROUTES } from '../navigation/routeNames';

const MEAL_GOAL_KEY_BY_MEAL_TYPE = {
  breakfast: 'breakfast',
  morning_snack: 'morningSnack',
  lunch: 'lunch',
  evening_snack: 'eveningSnack',
  dinner: 'dinner',
};

export const MEAL_ROWS = [
  { id: 'breakfast', label: 'Breakfast', goalKey: 'breakfast' },
  { id: 'morning_snack', label: 'Morning Snack', goalKey: 'morningSnack' },
  { id: 'lunch', label: 'Lunch', goalKey: 'lunch' },
  { id: 'evening_snack', label: 'Evening Snack', goalKey: 'eveningSnack' },
  { id: 'dinner', label: 'Dinner', goalKey: 'dinner' },
];

export const MEAL_EMPTY_HINT = {
  breakfast: 'ALL YOU NEED IS SOME BREAKFAST',
  morningSnack: 'ALL YOU NEED IS A MORNING SNACK',
  lunch: 'ALL YOU NEED IS SOME LUNCH',
  eveningSnack: 'ALL YOU NEED IS AN EVENING SNACK',
  dinner: 'ALL YOU NEED IS SOME DINNER',
};

export function useAllDayFoodEatenViewModel() {
  const navigation = useNavigation();
  const { dailyCalories, mealCalorieTargets } = useHomeBootstrap();
  const [loading, setLoading] = useState(true);
  const [caloriesEaten, setCaloriesEaten] = useState(0);
  const [mealCaloriesEaten, setMealCaloriesEaten] = useState(
    EMPTY_MEAL_CALORIES_EATEN,
  );
  const [, setConsumedMacros] = useState(null);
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

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return {
    dailyCalories,
    mealCalorieTargets,
    loading,
    caloriesEaten,
    mealCaloriesEaten,
    foodLogsByMeal,
    handleSwipeableWillOpen,
    handleDeleteFood,
    handleMealAddPress,
    handleBack,
  };
}
