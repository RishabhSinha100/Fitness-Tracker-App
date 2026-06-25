import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { LayoutAnimation, Platform, UIManager } from 'react-native';

import { getCurrentUser } from '../firebase/auth';
import { EXERCISE_CATEGORIES } from '../firebase/exerciseFirestore';
import {
  buildCompletionKey,
  DEFAULT_EXERCISE_COUNT,
  loadTodayCompletedExercises,
  toggleExerciseCompletedToday,
  updateCompletedExerciseCount,
} from '../firebase/completedExerciseFirestore';
import { loadExercisesForTraining } from '../firebase/exerciseFirestore';

const CATEGORIES = ['All', ...EXERCISE_CATEGORIES];

export function useTrackViewModel() {
  const [selectedCategories, setSelectedCategories] = useState(['All']);
  const [exercises, setExercises] = useState([]);
  const [completedKeys, setCompletedKeys] = useState(() => new Set());
  const [countsByKey, setCountsByKey] = useState({});
  const [togglingKey, setTogglingKey] = useState(null);
  const [countUpdatingKey, setCountUpdatingKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useLayoutEffect(() => {
    if (
      Platform.OS === 'android' &&
      UIManager.setLayoutAnimationEnabledExperimental
    ) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchExercises() {
      setLoading(true);
      setError(null);

      if (!getCurrentUser()?.uid) {
        setError('Sign in to load exercises.');
        setLoading(false);
        return;
      }

      try {
        const [list, todayCompleted] = await Promise.all([
          loadExercisesForTraining(),
          loadTodayCompletedExercises(),
        ]);
        if (!cancelled) {
          setExercises(list);
          setCompletedKeys(todayCompleted.completedKeys);
          setCountsByKey(todayCompleted.countsByKey);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message ?? 'Could not load exercises.');
          setExercises([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchExercises();

    return () => {
      cancelled = true;
    };
  }, []);

  const visibleCards = useMemo(() => {
    let list = exercises;

    if (
      !selectedCategories.includes('All') &&
      selectedCategories.length > 0
    ) {
      list = exercises.filter((item) =>
        selectedCategories.includes(item.category),
      );
    }

    return [...list].sort((a, b) => {
      const aDone = completedKeys.has(buildCompletionKey(a.category, a.id));
      const bDone = completedKeys.has(buildCompletionKey(b.category, b.id));

      if (aDone !== bDone) {
        return aDone ? -1 : 1;
      }

      return (a.order ?? 0) - (b.order ?? 0);
    });
  }, [exercises, selectedCategories, completedKeys]);

  const sortedCategories = useMemo(
    () => [
      'All',
      ...CATEGORIES.filter(
        (item) =>
          item !== 'All' && selectedCategories.includes(item),
      ),
      ...CATEGORIES.filter(
        (item) =>
          item !== 'All' && !selectedCategories.includes(item),
      ),
    ],
    [selectedCategories],
  );

  const getCountForKey = useCallback(
    (key) => countsByKey[key] ?? DEFAULT_EXERCISE_COUNT,
    [countsByKey],
  );

  const handleCountChange = useCallback(
    async (item, delta) => {
      const key = buildCompletionKey(item.category, item.id);
      const current = getCountForKey(key);
      const next = Math.max(DEFAULT_EXERCISE_COUNT, current + delta);

      if (next === current) {
        return;
      }

      setCountsByKey((prev) => ({ ...prev, [key]: next }));

      if (!completedKeys.has(key)) {
        return;
      }

      setCountUpdatingKey(key);

      try {
        await updateCompletedExerciseCount(item, next);
      } catch (err) {
        setCountsByKey((prev) => ({ ...prev, [key]: current }));
        setError(err?.message ?? 'Could not update count.');
      } finally {
        setCountUpdatingKey(null);
      }
    },
    [completedKeys, getCountForKey],
  );

  const handleToggleComplete = useCallback(
    async (item) => {
      const key = buildCompletionKey(item.category, item.id);
      const wasCompleted = completedKeys.has(key);
      const count = getCountForKey(key);

      setTogglingKey(key);
      setCompletedKeys((prev) => {
        const next = new Set(prev);
        if (wasCompleted) {
          next.delete(key);
        } else {
          next.add(key);
        }
        return next;
      });

      if (!wasCompleted) {
        setCountsByKey((prev) => ({
          ...prev,
          [key]: count,
        }));
      }

      try {
        const nowCompleted = await toggleExerciseCompletedToday(
          item,
          wasCompleted,
          count,
        );
        setCompletedKeys((prev) => {
          const next = new Set(prev);
          if (nowCompleted) {
            next.add(key);
          } else {
            next.delete(key);
          }
          return next;
        });
        if (!nowCompleted) {
          setCountsByKey((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
        }
      } catch (err) {
        setCompletedKeys((prev) => {
          const next = new Set(prev);
          if (wasCompleted) {
            next.add(key);
          } else {
            next.delete(key);
          }
          return next;
        });
        if (!wasCompleted) {
          setCountsByKey((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
        }
        setError(err?.message ?? 'Could not update completion.');
      } finally {
        setTogglingKey(null);
      }
    },
    [completedKeys, getCountForKey],
  );

  const handleCategoryPress = useCallback((item) => {
    LayoutAnimation.configureNext(
      LayoutAnimation.Presets.easeInEaseOut,
    );

    if (item === 'All') {
      setSelectedCategories(['All']);
      return;
    }

    setSelectedCategories((prev) => {
      let updated = prev.filter((cat) => cat !== 'All');

      if (updated.includes(item)) {
        updated = updated.filter((cat) => cat !== item);
      } else {
        updated = [...updated, item];
      }

      if (updated.length === 0) {
        return ['All'];
      }

      return updated;
    });
  }, []);

  const keyExtractor = useCallback((item) => `${item.category}_${item.id}`, []);

  return {
    selectedCategories,
    completedKeys,
    togglingKey,
    countUpdatingKey,
    loading,
    error,
    visibleCards,
    sortedCategories,
    getCountForKey,
    handleCountChange,
    handleToggleComplete,
    handleCategoryPress,
    keyExtractor,
  };
}
