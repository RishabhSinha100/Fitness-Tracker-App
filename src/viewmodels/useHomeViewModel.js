import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import {
  DEFAULT_WATER_GLASS_GOAL,
  EMPTY_MEAL_CALORIES_EATEN,
  loadDailyTrackToday,
} from '../firebase/dailyTrackFirestore';
import { loadTodayWorkoutCaloriesBurned } from '../firebase/completedExerciseFirestore';
import {
  loadGoalWeightKgFromFirestore,
  loadUserProfileFromFirestore,
} from '../firebase/profileFirestore';
import { useHomeProgressiveMount } from '../hooks/useDeferredMount';
import { HOME_STACK_ROUTES, TAB_ROUTES } from '../navigation/routeNames';
import { calculateWorkoutBurnGoalFromMedical } from '../utils/fitnessCalculations';

export function useHomeViewModel() {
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

  return {
    animatedIndex,
    mealTrackSheetRef,
    mount,
    dailyCalories,
    macroTargets,
    mealCalorieTargets,
    caloriesEaten,
    consumedMacros,
    mealCaloriesEaten,
    goalWeightKg,
    workoutCaloriesBurned,
    workoutBurnGoal,
    waterDrink,
    openMealTrackSheet,
    openAllDayFoodEaten,
    openAddScreen,
    openTrainingScreen,
    openWaterTracker,
    handleMealAddPress,
    waterGlassGoal: DEFAULT_WATER_GLASS_GOAL,
  };
}
