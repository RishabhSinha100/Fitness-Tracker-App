import React from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { useWaterTrackerViewModel } from '../viewmodels/useWaterTrackerViewModel';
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

export default function WaterTrackerScreen() {
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
  const vm = useWaterTrackerViewModel();

  return (
    <View style={styles.container}>
      <View style={[styles.headerSection, { paddingTop: contentTop }]}>
        <View style={styles.headerRow}>
          <Pressable
            onPress={vm.handleBack}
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

      {vm.loading ? (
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
              {vm.glassesDrunk} of {vm.goal} Glasses
            </Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${vm.progress}%` }]} />
            </View>
            <View style={styles.controlsRow}>
              <Pressable
                onPress={vm.removeGlass}
                disabled={vm.busy || vm.glassesDrunk <= 0}
                style={({ pressed }) => [
                  styles.sideIconBtn,
                  (vm.busy || vm.glassesDrunk <= 0) && styles.actionBtnDisabled,
                  pressed && !vm.busy && vm.glassesDrunk > 0 && styles.actionBtnPressed,
                ]}
              >
                <Ionicons name="remove" size={moderateScale(18)} color="#e5e7eb" />
              </Pressable>
              <View style={styles.glassCircle}>
                <Animated.View
                  style={[
                    styles.waterFill,
                    { height: vm.animatedFillHeight },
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
                onPress={vm.addGlass}
                disabled={vm.busy || vm.glassesDrunk >= vm.goal}
                style={({ pressed }) => [
                  styles.sideIconBtn,
                  (vm.busy || vm.glassesDrunk >= vm.goal) && styles.actionBtnDisabled,
                  pressed &&
                    !vm.busy &&
                    vm.glassesDrunk < vm.goal &&
                    styles.actionBtnPressed,
                ]}
              >
                {vm.busy ? (
                  <ActivityIndicator color="#e5e7eb" size="small" />
                ) : (
                  <Ionicons name="add" size={moderateScale(20)} color="#e5e7eb" />
                )}
              </Pressable>
            </View>
            <View style={styles.messageWrap}>
              <Text style={styles.glassInfoText}>1 Glass (250 Ml)</Text>
              <Text style={styles.hydrationTitle}>{vm.hydrationCopy.title}</Text>
              <Text style={styles.hydrationSubtitle}>{vm.hydrationCopy.subtitle}</Text>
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
