import { useNavigation, useRoute } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import { addFoodsToDailyTrack } from '../firebase/dailyTrackFirestore';
import {
  filterFoodsByQuery,
  loadSearchableFoods,
} from '../firebase/foodFirestore';
import { getCurrentUser } from '../firebase/auth';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { Spacing } from '../theme/spacing';
import { moderateScale } from '../utils/scaling';

const TRACK_STRIP_HEIGHT = moderateScale(52);
const ADDED_STRIP_HEIGHT = moderateScale(48);
const SEARCH_DISPLAY_LIMIT = 8;

function formatAddedFoodsSummary(foods) {
  if (!foods?.length) {
    return '';
  }
  const firstName = String(foods[0]?.name ?? 'Food').trim() || 'Food';
  if (foods.length === 1) {
    return `${firstName} added`;
  }
  const moreCount = foods.length - 1;
  const moreLabel = moreCount === 1 ? 'Food' : 'Foods';
  return `${firstName} + ${moreCount} more ${moreLabel} added`;
}

export function useMealFoodSearchViewModel() {
  const navigation = useNavigation();
  const route = useRoute();
  const { mealLabel, mealId } = route.params ?? {};
  const { bottom: safeBottom } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [foods, setFoods] = useState([]);
  const [selectedFoods, setSelectedFoods] = useState([]);
  const [tracking, setTracking] = useState(false);

  const normalizedQuery = useMemo(() => query.trim(), [query]);

  const selectedFoodIds = useMemo(
    () => new Set(selectedFoods.map((f) => f.id)),
    [selectedFoods],
  );

  const hasSelection = selectedFoods.length > 0;

  const addedFoodsSummary = useMemo(
    () => formatAddedFoodsSummary(selectedFoods),
    [selectedFoods],
  );

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const searchPlaceholder =
    mealLabel != null && String(mealLabel).length > 0
      ? `Search food for ${mealLabel}`
      : 'Search food';

  const trackCtaLabel = mealLabel
    ? `Track For ${mealLabel}`
    : 'Track Food';

  const listBottomPadding = useMemo(() => {
    if (!hasSelection) {
      return safeBottom + Spacing.xl;
    }
    return (
      safeBottom +
      ADDED_STRIP_HEIGHT +
      TRACK_STRIP_HEIGHT +
      Spacing.lg
    );
  }, [hasSelection, safeBottom]);

  const handleSelectFood = useCallback((item) => {
    setSelectedFoods((prev) => {
      const alreadySelected = prev.some((f) => f.id === item.id);
      if (alreadySelected) {
        return prev.filter((f) => f.id !== item.id);
      }
      return [...prev, item];
    });
  }, []);

  const handleUndo = useCallback(() => {
    setSelectedFoods([]);
  }, []);

  const handleTrack = useCallback(async () => {
    if (!hasSelection || tracking) {
      return;
    }

    setTracking(true);
    try {
      await addFoodsToDailyTrack(selectedFoods, { mealId });
      navigation.goBack();
    } catch (e) {
      Alert.alert(
        'Could not track food',
        e?.message || 'Something went wrong. Try again.',
      );
    } finally {
      setTracking(false);
    }
  }, [hasSelection, mealId, navigation, selectedFoods, tracking]);

  const fetchFoods = useCallback(
    async (q) => {
      setLoading(true);
      setErrorMsg('');

      try {
        if (!getCurrentUser()?.uid) {
          setFoods([]);
          setErrorMsg('Sign in to search foods.');
          return;
        }

        const catalog = await loadSearchableFoods();
        setFoods(filterFoodsByQuery(catalog, q, SEARCH_DISPLAY_LIMIT));
      } catch (e) {
        console.log('fetchFoods error:', e?.code, e?.message);
        setErrorMsg(e?.message || 'Could not load foods.');
        setFoods([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled) return;
      fetchFoods(normalizedQuery);
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [fetchFoods, normalizedQuery]);

  return {
    query,
    setQuery,
    loading,
    errorMsg,
    foods,
    selectedFoodIds,
    hasSelection,
    addedFoodsSummary,
    handleBack,
    searchPlaceholder,
    trackCtaLabel,
    listBottomPadding,
    handleSelectFood,
    handleUndo,
    handleTrack,
    tracking,
    safeBottom,
  };
}
