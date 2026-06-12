import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Alert,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  addWaterDrinkGlass,
  DEFAULT_WATER_GLASS_GOAL,
  loadWaterDrinkToday,
  removeWaterDrinkGlass,
  waterDrinkProgressPercent,
} from '../firebase/dailyTrackFirestore';
import { getCurrentUser } from '../firebase/auth';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { Radius, Spacing } from '../theme/spacing';
import { fontFamily, fontSize } from '../theme/typography';
import { moderateScale } from '../utils/scaling';

import { Colors, TrackerColors } from '../theme/colors';

const ACCENT = Colors.primary;
const WATER_PROGRESS_BLUE = TrackerColors.blue;
const BACK_ICON_SIZE = moderateScale(22);
const GLASS_CIRCLE_SIZE = moderateScale(128);
const DROP_ICON_SIZE = moderateScale(44);
const SIDE_BTN_SIZE = moderateScale(42);
const WATER_FILL_TOP_RADIUS = moderateScale(14);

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

export default function WaterTrackerScreen() {
  const navigation = useNavigation();
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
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
          <Text style={styles.screenTitle}>Water</Text>
          <View style={styles.headerSideSpacer} />
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={ACCENT} />
        </View>
      ) : (
        <View
          style={[
            styles.content,
            { paddingBottom: contentBottom + Spacing.lg },
          ]}
        >
          <View style={styles.mainCard}>
            <Text style={styles.mainValue}>
              {glassesDrunk} of {goal} Glasses
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <View style={styles.controlsRow}>
              <Pressable
                onPress={removeGlass}
                disabled={busy || glassesDrunk <= 0}
                style={({ pressed }) => [
                  styles.sideIconBtn,
                  (busy || glassesDrunk <= 0) && styles.actionBtnDisabled,
                  pressed && !busy && glassesDrunk > 0 && styles.actionBtnPressed,
                ]}
              >
                <Ionicons name="remove" size={moderateScale(18)} color="#e5e7eb" />
              </Pressable>
              <View style={styles.glassCircle}>
                <Animated.View
                  style={[
                    styles.waterFill,
                    { height: animatedFillHeight },
                  ]}
                />
                <Ionicons
                  name="water"
                  size={DROP_ICON_SIZE}
                  color="#2563eb"
                  style={styles.dropIcon}
                />
              </View>
              <Pressable
                onPress={addGlass}
                disabled={busy || glassesDrunk >= goal}
                style={({ pressed }) => [
                  styles.sideIconBtn,
                  (busy || glassesDrunk >= goal) && styles.actionBtnDisabled,
                  pressed &&
                    !busy &&
                    glassesDrunk < goal &&
                    styles.actionBtnPressed,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#e5e7eb" size="small" />
                ) : (
                  <Ionicons name="add" size={moderateScale(20)} color="#e5e7eb" />
                )}
              </Pressable>
            </View>
            <View style={styles.messageWrap}>
              <Text style={styles.glassInfoText}>1 Glass (250 Ml)</Text>
              <Text style={styles.hydrationTitle}>{hydrationCopy.title}</Text>
              <Text style={styles.hydrationSubtitle}>{hydrationCopy.subtitle}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  headerSection: {
    paddingHorizontal: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: moderateScale(36),
    height: moderateScale(36),
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  screenTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#fff',
    fontSize: fontSize.lg,
    fontFamily: fontFamily.medium,
  },
  headerSideSpacer: {
    width: moderateScale(36),
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
    justifyContent: 'flex-start',
  },
  mainCard: {
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderDark,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  mainValue: {
    color: '#fff',
    fontSize: fontSize.xl,
    fontFamily: fontFamily.bold,
    textAlign: 'center',
    flexShrink: 1,
  },
  progressTrack: {
    height: moderateScale(8),
    borderRadius: Radius.full,
    backgroundColor: '#1f2937',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
    backgroundColor: WATER_PROGRESS_BLUE,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    width: '100%',
  },
  sideIconBtn: {
    width: SIDE_BTN_SIZE,
    height: SIDE_BTN_SIZE,
    borderRadius: Radius.md,
    backgroundColor: Colors.trackerCardInner,
    borderWidth: 1,
    borderColor: Colors.borderMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassCircle: {
    width: GLASS_CIRCLE_SIZE,
    height: GLASS_CIRCLE_SIZE,
    borderRadius: GLASS_CIRCLE_SIZE / 2,
    backgroundColor: '#dbeafe',
    borderWidth: moderateScale(2),
    borderColor: '#93c5fd',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#60a5fa',
    borderTopLeftRadius: WATER_FILL_TOP_RADIUS,
    borderTopRightRadius: WATER_FILL_TOP_RADIUS,
  },
  dropIcon: {
    zIndex: 2,
  },
  actionBtnPressed: {
    opacity: 0.88,
  },
  actionBtnDisabled: {
    opacity: 0.45,
  },
  messageWrap: {
    gap: Spacing.xxs,
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
  },
  glassInfoText: {
    color: '#bfdbfe',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
    textAlign: 'center',
  },
  hydrationTitle: {
    color: '#dbeafe',
    fontSize: fontSize.md,
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
  },
  hydrationSubtitle: {
    color: '#93c5fd',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    textAlign: 'center',
    flexShrink: 1,
  },
});
