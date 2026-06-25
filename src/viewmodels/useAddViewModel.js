import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, InteractionManager, Keyboard } from 'react-native';

import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import { getCurrentUser } from '../firebase/auth';
import {
  loadUserProfileFromFirestore,
  saveUserProfileToFirestore,
} from '../firebase/profileFirestore';
import { saveUserProfile } from '../storage/profileStore';
import {
  calculateFitnessPlan,
  calculateMealCalorieTargets,
} from '../utils/fitnessCalculations';

function isFormValuesComplete(values) {
  return (
    values.weightKg != null &&
    values.age != null &&
    values.heightCm != null &&
    values.goalWeightKg != null &&
    values.timelineMonths != null
  );
}

export function useAddViewModel() {
  const [weightKg, setWeightKg] = useState(null);
  const [age, setAge] = useState(null);
  const [heightCm, setHeightCm] = useState(null);
  const [goalWeightKg, setGoalWeightKg] = useState(null);
  const [timelineMonths, setTimelineMonths] = useState(null);
  const [gender, setGender] = useState('Male');
  const [mountForm, setMountForm] = useState(false);
  const [showPlanCard, setShowPlanCard] = useState(false);
  const [savedPlanSnapshot, setSavedPlanSnapshot] = useState(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const { setNutritionTargets } = useHomeBootstrap();

  const userEmail = getCurrentUser()?.email ?? '';

  const isProfileComplete =
    weightKg != null &&
    age != null &&
    heightCm != null &&
    goalWeightKg != null &&
    timelineMonths != null;

  const fitnessPlan = useMemo(() => {
    if (!isProfileComplete) {
      return null;
    }
    return calculateFitnessPlan({
      gender,
      age,
      weightKg,
      heightCm,
      goalWeightKg,
      months: timelineMonths,
    });
  }, [
    gender,
    age,
    weightKg,
    heightCm,
    goalWeightKg,
    timelineMonths,
    isProfileComplete,
  ]);

  useEffect(() => {
    let cancelled = false;
    const timers = [];

    const task = InteractionManager.runAfterInteractions(() => {
      if (cancelled) {
        return;
      }
      setMountForm(true);
    });

    return () => {
      cancelled = true;
      if (typeof task.cancel === 'function') {
        task.cancel();
      }
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (!mountForm) {
      return;
    }

    let cancelled = false;

    loadUserProfileFromFirestore()
      .then((medical) => {
        if (cancelled || !medical) {
          return;
        }

        setGender(medical.gender);
        setWeightKg(medical.weightKg);
        setAge(medical.age);
        setHeightCm(medical.heightCm);
        setGoalWeightKg(medical.goalWeightKg);
        setTimelineMonths(medical.timelineMonths);

        const loadedComplete =
          medical.age != null &&
          medical.weightKg != null &&
          medical.heightCm != null &&
          medical.goalWeightKg != null &&
          medical.timelineMonths != null;

        if (medical.hasSavedPlan && loadedComplete) {
          const plan = calculateFitnessPlan({
            gender: medical.gender,
            age: medical.age,
            weightKg: medical.weightKg,
            heightCm: medical.heightCm,
            goalWeightKg: medical.goalWeightKg,
            months: medical.timelineMonths,
          });
          setSavedPlanSnapshot(plan);
          setShowPlanCard(true);
          setNutritionTargets({
            dailyCalories: plan.targetCalories,
            weightKg: medical.weightKg,
            macroTargets: medical.macroTargets ?? plan.macros,
            mealCalorieTargets: medical.mealCalorieTargets,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [mountForm, setNutritionTargets]);

  const handleSave = useCallback(async () => {
    Keyboard.dismiss();
    if (saving) {
      return;
    }

    const values = formRef.current?.getValuesForSave();
    if (!values || !isFormValuesComplete(values)) {
      Alert.alert(
        'Incomplete profile',
        'Please fill in all fields before saving.',
      );
      return;
    }

    const plan = calculateFitnessPlan({
      gender,
      age: values.age,
      weightKg: values.weightKg,
      heightCm: values.heightCm,
      goalWeightKg: values.goalWeightKg,
      months: values.timelineMonths,
    });

    setSaving(true);
    try {
      formRef.current?.commitAll();

      await saveUserProfileToFirestore({
        gender,
        age: values.age,
        weightKg: values.weightKg,
        heightCm: values.heightCm,
        goalWeightKg: values.goalWeightKg,
        timelineMonths: values.timelineMonths,
        plan,
      });

      saveUserProfile({
        gender,
        age: values.age,
        weightKg: values.weightKg,
        heightCm: values.heightCm,
        goalWeightKg: values.goalWeightKg,
        timelineMonths: values.timelineMonths,
        plan,
      });

      setSavedPlanSnapshot(plan);
      setShowPlanCard(true);
      setNutritionTargets({
        dailyCalories: plan.targetCalories,
        weightKg: values.weightKg,
        macroTargets: plan.macros,
        mealCalorieTargets: calculateMealCalorieTargets(plan.targetCalories),
      });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1600);
    } catch (error) {
      Alert.alert(
        'Could not save',
        error?.message || 'Something went wrong. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }, [gender, saving, setNutritionTargets]);

  return {
    weightKg,
    setWeightKg,
    age,
    setAge,
    heightCm,
    setHeightCm,
    goalWeightKg,
    setGoalWeightKg,
    timelineMonths,
    setTimelineMonths,
    gender,
    setGender,
    mountForm,
    showPlanCard,
    savedPlanSnapshot,
    savedFlash,
    saving,
    formRef,
    userEmail,
    fitnessPlan,
    handleSave,
  };
}
