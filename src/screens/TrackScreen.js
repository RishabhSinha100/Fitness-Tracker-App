import React, {
  useCallback,
  useMemo,
} from 'react';

import Animated, { Layout, LinearTransition } from 'react-native-reanimated';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  buildCompletionKey,
  DEFAULT_EXERCISE_COUNT,
} from '../firebase/completedExerciseFirestore';
import { fontFamily, fontSize } from '../theme/typography';
import { Radius, Spacing } from '../theme/spacing';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { useTrackViewModel } from '../viewmodels/useTrackViewModel';
import { Colors } from '../theme/colors';
import { moderateScale } from '../utils/scaling';

const QR_ICON_SIZE = moderateScale(22);
const CATEGORY_CHECK_ICON_SIZE = moderateScale(14);
const ICON_BOX_SIZE = moderateScale(46);
const WORKOUT_CARD_MIN_HEIGHT = moderateScale(68);
const COMPLETED_BOX_WIDTH = moderateScale(78);
const COMPLETED_BOX_HEIGHT = moderateScale(34);
const COMPLETED_CHECK_ICON_SIZE = moderateScale(14);
const COUNT_STEPPER_HEIGHT = moderateScale(28);
const COUNT_BTN_WIDTH = moderateScale(24);
const COUNT_ICON_SIZE = moderateScale(14);

/** Same spring layout as All Day Food Eaten — cards slide when reordering. */
const EXERCISE_ROW_LAYOUT = LinearTransition.springify()
  .damping(20)
  .stiffness(140);

function WorkoutCard({
  item,
  completed,
  count,
  toggling,
  countBusy,
  onToggleComplete,
  onIncrementCount,
  onDecrementCount,
}) {
  const caloriesLabel = `${item.caloriesMin}-${item.caloriesMax} kcal / 10 min`;
  const atMinCount = count <= DEFAULT_EXERCISE_COUNT;

  return (
    <View style={styles.workoutCard}>
      <View style={styles.workoutCardLeft}>
        <View style={styles.workoutTextBlock}>
          <Text style={styles.workoutTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.workoutSub} numberOfLines={1}>
            {item.target} · {item.difficulty}
          </Text>
          <Text style={styles.workoutCalories} numberOfLines={1}>
            {caloriesLabel}
          </Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <View style={styles.countStepper}>
          <Pressable
            onPress={onDecrementCount}
            disabled={countBusy || atMinCount}
            style={({ pressed }) => [
              styles.countBtn,
              atMinCount && styles.countBtnDisabled,
              pressed && !atMinCount && !countBusy && styles.countBtnPressed,
            ]}
            hitSlop={6}
          >
            <Ionicons
              name="remove"
              size={COUNT_ICON_SIZE}
              color={atMinCount ? '#4b5563' : '#e5e7eb'}
            />
          </Pressable>
          <View style={styles.countValueWrap}>
            <Text style={styles.countValue}>{count}</Text>
          </View>
          <Pressable
            onPress={onIncrementCount}
            disabled={countBusy}
            style={({ pressed }) => [
              styles.countBtn,
              pressed && !countBusy && styles.countBtnPressed,
            ]}
            hitSlop={6}
          >
            <Ionicons name="add" size={COUNT_ICON_SIZE} color="#e5e7eb" />
          </Pressable>
        </View>

        <Pressable
          onPress={onToggleComplete}
          disabled={toggling}
          style={({ pressed }) => [
            styles.completedBox,
            completed && styles.completedBoxActive,
            pressed && !toggling && styles.completedBoxPressed,
            toggling && styles.completedBoxDisabled,
          ]}
        >
          {toggling ? (
            <ActivityIndicator
              color={completed ? '#fff' : Colors.primary}
              size="small"
            />
          ) : (
            <View style={styles.completedBoxInner}>
              {completed ? (
                <Ionicons
                  name="checkmark-circle"
                  size={COMPLETED_CHECK_ICON_SIZE}
                  color="#fff"
                />
              ) : null}
              <Text
                style={[
                  styles.completedText,
                  completed && styles.completedTextActive,
                ]}
              >
                Completed
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const MemoWorkoutCard = React.memo(WorkoutCard);

export default function TrackScreen() {
  const { contentTop, contentBottom } = useLayoutInsets();
  const vm = useTrackViewModel();
  const {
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
  } = vm;

  const renderItem = useCallback(
    ({ item }) => {
      const key = buildCompletionKey(item.category, item.id);
      const count = getCountForKey(key);

      return (
        <Animated.View layout={EXERCISE_ROW_LAYOUT} style={styles.exerciseRowWrap}>
          <MemoWorkoutCard
            item={item}
            completed={completedKeys.has(key)}
            count={count}
            toggling={togglingKey === key}
            countBusy={countUpdatingKey === key}
            onToggleComplete={() => handleToggleComplete(item)}
            onIncrementCount={() => handleCountChange(item, 1)}
            onDecrementCount={() => handleCountChange(item, -1)}
          />
        </Animated.View>
      );
    },
    [
      completedKeys,
      togglingKey,
      countUpdatingKey,
      getCountForKey,
      handleToggleComplete,
      handleCountChange,
    ],
  );

  const listEmpty = useMemo(() => {
    if (loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      );
    }

    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>No exercises found.</Text>
      </View>
    );
  }, [loading, error]);

  return (
    <View style={styles.container}>
      <View style={[styles.topSection, { paddingTop: contentTop }]}>
        <View style={styles.headerSection}>
          <View style={styles.header}>
            <View style={styles.headerTextBlock}>
              <Text style={styles.title} numberOfLines={1}>
                X Fitness
              </Text>
              <Text style={styles.subTitle} numberOfLines={1}>
                TRAIN-POWER-TRANSFORM
              </Text>
            </View>
            <View style={styles.iconBox}>
              <Ionicons
                name="qr-code-outline"
                size={QR_ICON_SIZE}
                color={Colors.primary}
              />
            </View>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContainer}
        >
          {sortedCategories.map((item) => {
            const isSelected = selectedCategories.includes(item);

            return (
              <Animated.View key={item} layout={Layout.springify()}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleCategoryPress(item)}
                  style={[
                    styles.categoryButton,
                    isSelected && styles.selectedCategoryButton,
                  ]}
                >
                  <View style={styles.categoryRow}>
                    <Text
                      style={[
                        styles.categoryText,
                        isSelected && styles.selectedCategoryText,
                      ]}
                    >
                      {item}
                    </Text>
                    {isSelected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={CATEGORY_CHECK_ICON_SIZE}
                        color="#fff"
                      />
                    ) : null}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </ScrollView>
      </View>

      <Animated.FlatList
        style={styles.list}
        data={visibleCards}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        itemLayoutAnimation={EXERCISE_ROW_LAYOUT}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          visibleCards.length === 0 && styles.scrollContentEmpty,
          { paddingBottom: contentBottom },
        ]}
        ListEmptyComponent={listEmpty}
        initialNumToRender={10}
        maxToRenderPerBatch={12}
        windowSize={8}
        removeClippedSubviews={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },

  topSection: {
    backgroundColor: '#000',
  },

  headerSection: {
    paddingHorizontal: Spacing.content,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },

  headerTextBlock: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xs,
  },

  title: {
    color: '#fff',
    fontSize: fontSize['6xl'],
    fontFamily: fontFamily.bold,
  },

  subTitle: {
    color: '#9ca3af',
    fontSize: fontSize.xs,
  },

  iconBox: {
    width: ICON_BOX_SIZE,
    height: ICON_BOX_SIZE,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.trackerCardInner,
    flexShrink: 0,
  },

  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxs,
  },

  categoryButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.md,
    backgroundColor: '#0d0d0d',
    borderWidth: 1,
    borderColor: '#1f1f1f',
    justifyContent: 'center',
    alignItems: 'center',
  },

  selectedCategoryButton: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },

  categoryText: {
    color: '#ffffff',
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
  },

  selectedCategoryText: {
    color: '#ffffff',
    fontFamily: fontFamily.bold,
  },

  list: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.lg,
  },

  exerciseRowWrap: {
    marginBottom: Spacing.md,
  },

  scrollContentEmpty: {
    flex: 1,
  },

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing['3xl'],
  },

  errorText: {
    color: '#f87171',
    fontSize: fontSize.base,
    fontFamily: fontFamily.medium,
    textAlign: 'center',
  },

  emptyText: {
    color: '#9ca3af',
    fontSize: fontSize.base,
    fontFamily: fontFamily.medium,
  },

  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    minHeight: WORKOUT_CARD_MIN_HEIGHT,
    paddingLeft: Spacing.md,
    paddingRight: Spacing.sm,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderDark,
  },

  workoutCardLeft: {
    flex: 1,
    minWidth: 0,
  },

  workoutTextBlock: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.xxs,
  },

  workoutTitle: {
    color: '#fff',
    fontSize: fontSize.base,
    fontFamily: fontFamily.bold,
  },

  workoutSub: {
    color: '#9ca3af',
    fontSize: fontSize.xs,
  },

  workoutCalories: {
    color: Colors.primary,
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
  },

  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flexShrink: 0,
    maxWidth: '48%',
    marginLeft: Spacing.xs,
  },

  countStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: COUNT_STEPPER_HEIGHT,
    borderRadius: Radius.sm,
    marginRight: Spacing.xxs,
    backgroundColor: Colors.trackerCardInner,
    borderWidth: 1,
    borderColor: Colors.borderMuted,
    overflow: 'hidden',
  },

  countBtn: {
    width: COUNT_BTN_WIDTH,
    height: COUNT_STEPPER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.trackerCardRaised,
  },

  countBtnPressed: {
    backgroundColor: '#2a2a2a',
  },

  countBtnDisabled: {
    backgroundColor: Colors.trackerCardInner,
  },

  countValueWrap: {
    minWidth: moderateScale(20),
    paddingHorizontal: Spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countValue: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.bold,
    textAlign: 'center',
    includeFontPadding: false,
  },

  completedBox: {
    width: COMPLETED_BOX_WIDTH,
    height: COMPLETED_BOX_HEIGHT,
    borderRadius: moderateScale(8),
    backgroundColor: Colors.trackerCardInner,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderMuted,
    flexShrink: 0,
  },

  completedBoxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },

  completedBoxPressed: {
    opacity: 0.88,
  },

  completedBoxDisabled: {
    opacity: 0.65,
  },

  completedBoxInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: Spacing.xxs,
  },

  completedText: {
    color: '#d1d5db',
    fontSize: moderateScale(10),
    fontFamily: fontFamily.semibold,
    textAlign: 'center',
    includeFontPadding: false,
  },

  completedTextActive: {
    color: '#fff',
  },
});
