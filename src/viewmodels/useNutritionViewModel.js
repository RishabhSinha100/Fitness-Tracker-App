import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { getCurrentUser } from '../firebase/auth';
import {
  foodsArrayToMap,
  loadAllFoods,
} from '../firebase/foodFirestore';
import { TAB_ROUTES } from '../navigation/routeNames';

export function useNutritionViewModel() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [foodById, setFoodById] = useState({});

  const handleBack = useCallback(() => {
    navigation.getParent()?.navigate(TAB_ROUTES.HOME);
  }, [navigation]);

  const loadFoods = useCallback(async () => {
    setLoading(true);
    try {
      if (!getCurrentUser()?.uid) {
        setFoodById({});
        return;
      }
      const foods = await loadAllFoods();
      setFoodById(foodsArrayToMap(foods));
    } catch (e) {
      console.warn('[Nutrition] load foods:', e?.message);
      setFoodById({});
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFoods();
  }, [loadFoods]);

  const proteinFacts = useMemo(() => {
    return Object.values(foodById)
      .filter((food) => food?.proteinLevel)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [foodById]);

  return {
    loading,
    foodById,
    proteinFacts,
    handleBack,
  };
}
