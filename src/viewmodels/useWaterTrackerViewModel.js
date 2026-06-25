import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing } from 'react-native';

import {
  addWaterDrinkGlass,
  DEFAULT_WATER_GLASS_GOAL,
  loadWaterDrinkToday,
  removeWaterDrinkGlass,
  waterDrinkProgressPercent,
} from '../firebase/dailyTrackFirestore';
import { getCurrentUser } from '../firebase/auth';
import { moderateScale } from '../utils/scaling';

const GLASS_CIRCLE_SIZE = moderateScale(128);

const HYDRATION_MESSAGES = [
  {
    title: 'Awesome!',
    subtitle: 'You have 60 minutes until your next glass of water.',
  },
  {
    title: 'You rock!',
    subtitle: 'Have your next glass of water after 60 min.',
  },
  {
    title: 'Bottoms up Glup!',
    subtitle: 'Get your next glass in 60 min.',
  },
  {
    title: 'Way to go!',
    subtitle: 'Every glass of water counts. Track another in 60 min.',
  },
  {
    title: 'Half-way there!',
    subtitle: 'Have your next glass of water after 60 min.',
  },
];

function getHydrationCopy(glassesDrunk) {
  const index = Math.max(0, glassesDrunk - 1) % HYDRATION_MESSAGES.length;
  return HYDRATION_MESSAGES[index];
}

export function useWaterTrackerViewModel() {
  const navigation = useNavigation();
  const [glassesDrunk, setGlassesDrunk] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const goal = DEFAULT_WATER_GLASS_GOAL;
  const progress = waterDrinkProgressPercent(glassesDrunk, goal);
  const hydrationCopy = getHydrationCopy(glassesDrunk);
  const fillAnim = useRef(new Animated.Value(progress)).current;

  useEffect(() => {
    Animated.timing(fillAnim, {
      toValue: progress,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [fillAnim, progress]);

  const animatedFillHeight = fillAnim.interpolate({
    inputRange: [0, 100],
    outputRange: [0, GLASS_CIRCLE_SIZE],
  });

  const loadWater = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
    }
    try {
      if (!getCurrentUser()?.uid) {
        setGlassesDrunk(0);
        if (!silent) {
          Alert.alert('Sign in required', 'Sign in to track your water intake.');
        }
        return;
      }
      const glasses = await loadWaterDrinkToday();
      setGlassesDrunk(glasses);
    } catch (error) {
      if (!silent) {
        Alert.alert('Could not load water', error?.message ?? 'Try again.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadWater();
    }, [loadWater]),
  );

  const addGlass = useCallback(async () => {
    if (busy || glassesDrunk >= goal) {
      return;
    }
    setBusy(true);
    const previous = glassesDrunk;
    setGlassesDrunk((prev) => Math.min(goal, prev + 1));
    try {
      const next = await addWaterDrinkGlass();
      setGlassesDrunk(Math.min(goal, next));
    } catch (error) {
      setGlassesDrunk(previous);
      Alert.alert('Could not save', error?.message ?? 'Try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, glassesDrunk, goal]);

  const removeGlass = useCallback(async () => {
    if (busy || glassesDrunk <= 0) {
      return;
    }
    setBusy(true);
    const previous = glassesDrunk;
    setGlassesDrunk((prev) => Math.max(0, prev - 1));
    try {
      const next = await removeWaterDrinkGlass();
      setGlassesDrunk(next);
    } catch (error) {
      setGlassesDrunk(previous);
      Alert.alert('Could not save', error?.message ?? 'Try again.');
    } finally {
      setBusy(false);
    }
  }, [busy, glassesDrunk]);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return {
    glassesDrunk,
    loading,
    busy,
    goal,
    progress,
    hydrationCopy,
    animatedFillHeight,
    addGlass,
    removeGlass,
    handleBack,
  };
}
