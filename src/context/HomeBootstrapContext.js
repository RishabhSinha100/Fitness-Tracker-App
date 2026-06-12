import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  calculateDailyMacros,
  calculateMealCalorieTargets,
  DEFAULT_MACRO_WEIGHT_KG,
} from '../utils/fitnessCalculations';

export const DEFAULT_DAILY_CALORIES = 2300;

export const DEFAULT_MACRO_TARGETS = calculateDailyMacros({
  targetCalories: DEFAULT_DAILY_CALORIES,
  weightKg: DEFAULT_MACRO_WEIGHT_KG,
});

export const DEFAULT_MEAL_CALORIE_TARGETS =
  calculateMealCalorieTargets(DEFAULT_DAILY_CALORIES);

const defaultValue = {
  interactionsEnabled: true,
  setInteractionsEnabled: () => {},
  dailyCalories: DEFAULT_DAILY_CALORIES,
  macroTargets: DEFAULT_MACRO_TARGETS,
  mealCalorieTargets: DEFAULT_MEAL_CALORIE_TARGETS,
  hasCalorieTarget: false,
  setNutritionTargets: () => {},
};

export const HomeBootstrapContext = createContext(defaultValue);

export function HomeBootstrapProvider({ children }) {
  const [interactionsEnabled, setInteractionsEnabled] = useState(false);
  const [dailyCalories, setDailyCaloriesState] = useState(
    DEFAULT_DAILY_CALORIES,
  );
  const [macroTargets, setMacroTargetsState] = useState(DEFAULT_MACRO_TARGETS);
  const [mealCalorieTargets, setMealCalorieTargetsState] = useState(
    DEFAULT_MEAL_CALORIE_TARGETS,
  );
  const [hasCalorieTarget, setHasCalorieTarget] = useState(false);

  const setNutritionTargets = React.useCallback(
    ({
      dailyCalories: calories,
      weightKg,
      macroTargets: storedMacros,
      mealCalorieTargets: storedMeals,
    }) => {
      const numericCal = Number(calories);
      if (!Number.isFinite(numericCal) || numericCal <= 0) {
        setDailyCaloriesState(DEFAULT_DAILY_CALORIES);
        setMacroTargetsState(DEFAULT_MACRO_TARGETS);
        setMealCalorieTargetsState(DEFAULT_MEAL_CALORIE_TARGETS);
        setHasCalorieTarget(false);
        return;
      }

      const roundedCal = Math.round(numericCal);
      const weight =
        Number(weightKg) > 0 ? Number(weightKg) : DEFAULT_MACRO_WEIGHT_KG;

      const hasStoredMacros =
        storedMacros &&
        storedMacros.proteinG > 0 &&
        storedMacros.fatG > 0 &&
        storedMacros.carbsG > 0 &&
        storedMacros.fiberG > 0;

      const hasStoredMeals =
        storedMeals &&
        storedMeals.breakfast > 0 &&
        storedMeals.morningSnack > 0 &&
        storedMeals.lunch > 0 &&
        storedMeals.eveningSnack > 0 &&
        storedMeals.dinner > 0;

      setDailyCaloriesState(roundedCal);
      setMacroTargetsState(
        hasStoredMacros
          ? storedMacros
          : calculateDailyMacros({
              targetCalories: roundedCal,
              weightKg: weight,
            }),
      );
      setMealCalorieTargetsState(
        hasStoredMeals
          ? storedMeals
          : calculateMealCalorieTargets(roundedCal),
      );
      setHasCalorieTarget(true);
    },
    [],
  );

  const value = useMemo(
    () => ({
      interactionsEnabled,
      setInteractionsEnabled,
      dailyCalories,
      macroTargets,
      mealCalorieTargets,
      hasCalorieTarget,
      setNutritionTargets,
    }),
    [
      interactionsEnabled,
      dailyCalories,
      macroTargets,
      mealCalorieTargets,
      hasCalorieTarget,
      setNutritionTargets,
    ],
  );

  return (
    <HomeBootstrapContext.Provider value={value}>
      {children}
    </HomeBootstrapContext.Provider>
  );
}

export function useHomeBootstrap() {
  return useContext(HomeBootstrapContext);
}
