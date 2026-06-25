import React, { useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  FlatList,
  StyleSheet,
  TextInput,
  View,
  Text,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  formatServingLabel,
} from '../firebase/foodFirestore';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { useMealFoodSearchViewModel } from '../viewmodels/useMealFoodSearchViewModel';
import { Radius, Spacing } from '../theme/spacing';
import { fontSize, Fonts } from '../theme/typography';
import { Colors, PrimarySurface } from '../theme/colors';
import { moderateScale } from '../utils/scaling';

const PLUS_ICON_SIZE = moderateScale(11);
const PLUS_BOX_SIZE = moderateScale(26);
const BACK_ICON_SIZE = moderateScale(24);
const SEARCH_ICON_SIZE = moderateScale(20);
const ACCENT = Colors.primary;
const ACCENT_LIGHT = PrimarySurface.fill18;
const TRACK_STRIP_HEIGHT = moderateScale(52);
const ADDED_STRIP_HEIGHT = moderateScale(48);

export default function MealFoodSearchScreen() {
  const { contentTop } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
  const vm = useMealFoodSearchViewModel();
  const {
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
  } = vm;

  const renderFoodCard = useCallback(
    ({ item }) => {
      const calories = Number(item?.calories);
      const name = item?.name ?? '';
      const calText = Number.isFinite(calories)
        ? `${Math.round(calories)} Cal`
        : '0 Cal';
      const calPerServing = `${calText} / serving`;
      const isSelected = selectedFoodIds.has(item?.id);

      const servingLabel = formatServingLabel(item);

      return (
        <View style={styles.foodRow}>
          <View style={styles.foodTextBlock}>
            <Text style={styles.foodName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.foodServing} numberOfLines={1}>
              {servingLabel}
            </Text>
          </View>
          <Text style={styles.foodCal}>{calPerServing}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSelected ? 'Food selected' : 'Add food'}
            style={({ pressed }) => [
              styles.plusBox,
              isSelected && styles.plusBoxSelected,
              pressed && styles.plusBoxPressed,
            ]}
            onPress={() => handleSelectFood(item)}
            hitSlop={6}
          >
            <Ionicons
              name={isSelected ? 'checkmark' : 'add'}
              size={PLUS_ICON_SIZE}
              color={isSelected ? '#ffffff' : ACCENT}
            />
          </Pressable>
        </View>
      );
    },
    [handleSelectFood, selectedFoodIds],
  );

  const listHeader = useMemo(() => {
    if (loading && foods.length === 0) {
      return (
        <View style={styles.listHeader}>
          <ActivityIndicator color={Colors.primary} />
        </View>
      );
    }

    if (!loading && errorMsg) {
      return (
        <View style={styles.listHeader}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      );
    }

    return null;
  }, [loading, foods.length, errorMsg]);

  return (
    <View style={styles.container}>
      <View style={[styles.headerSection, { paddingTop: contentTop }]}>
        <Pressable
          onPress={handleBack}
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

        <View style={styles.searchField}>
          <Ionicons
            name="search"
            size={SEARCH_ICON_SIZE}
            color="#6b7280"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            placeholderTextColor="#6b7280"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>

        <Text style={styles.sectionTitle}>Frequently Tracked Food</Text>
      </View>

      <FlatList
        style={styles.list}
        data={foods}
        keyExtractor={(item) => String(item?.id)}
        renderItem={renderFoodCard}
        extraData={selectedFoodIds}
        ListHeaderComponent={listHeader}
        ItemSeparatorComponent={ListSeparator}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: listBottomPadding },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>No foods found.</Text>
          ) : null
        }
      />

      {hasSelection ? (
        <View style={[styles.footerWrap, { paddingBottom: safeBottom }]}>
          <View style={styles.addedStrip}>
            <Text style={styles.addedFoodText} numberOfLines={1}>
              {addedFoodsSummary}
            </Text>
            <Pressable
              onPress={handleUndo}
              style={({ pressed }) => [
                styles.undoButton,
                pressed && styles.undoButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Clear selected foods"
            >
              <Text style={styles.undoText}>Undo</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={handleTrack}
            disabled={tracking}
            style={({ pressed }) => [
              styles.trackStrip,
              pressed && !tracking && styles.trackStripPressed,
              tracking && styles.trackStripDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel={trackCtaLabel}
          >
            {tracking ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.trackStripText}>{trackCtaLabel}</Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function ListSeparator() {
  return <View style={styles.cardSeparator} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  headerSection: {
    paddingHorizontal: Spacing.content,
    paddingBottom: Spacing.lg,
  },
  backButton: {
    width: moderateScale(40),
    height: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -Spacing.sm,
    marginBottom: Spacing.sm,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121212',
    borderWidth: 1,
    borderColor: '#302d2d',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    minHeight: moderateScale(50),
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontFamily: Fonts.regular,
    fontSize: fontSize.lg,
    paddingVertical: Spacing.base,
  },
  sectionTitle: {
    marginTop: Spacing.lg,
    color: '#ffffff',
    fontFamily: Fonts.semibold,
    fontSize: fontSize.lg,
  },

  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.content,
    paddingTop: Spacing.xl,
  },
  footerWrap: {
    backgroundColor: '#000000',
  },
  addedStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: ADDED_STRIP_HEIGHT,
    paddingHorizontal: Spacing.content,
    paddingVertical: Spacing.sm,
    backgroundColor: ACCENT_LIGHT,
  },
  addedFoodText: {
    flex: 1,
    marginRight: Spacing.md,
    color: '#ffffff',
    fontFamily: Fonts.medium,
    fontSize: fontSize.md,
  },
  undoButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  undoButtonPressed: {
    opacity: 0.7,
  },
  undoText: {
    color: ACCENT,
    fontFamily: Fonts.semibold,
    fontSize: fontSize.md,
  },
  trackStrip: {
    minHeight: TRACK_STRIP_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    paddingHorizontal: Spacing.content,
  },
  trackStripPressed: {
    opacity: 0.9,
  },
  trackStripDisabled: {
    opacity: 0.85,
  },
  trackStripText: {
    color: '#ffffff',
    fontFamily: Fonts.semibold,
    fontSize: fontSize.md,
    textAlign: 'center',
  },
  listHeader: {
    paddingBottom: Spacing.lg,
    alignItems: 'center',
  },
  cardSeparator: {
    height: Spacing.xl,
  },
  emptyText: {
    marginTop: Spacing.md,
    textAlign: 'center',
    color: '#9ca3af',
    fontFamily: Fonts.regular,
    fontSize: fontSize.md,
  },
  errorText: {
    textAlign: 'center',
    color: '#f87171',
    fontFamily: Fonts.regular,
    fontSize: fontSize.md,
  },

  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foodTextBlock: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  foodName: {
    color: '#ffffff',
    fontFamily: Fonts.regular,
    fontSize: fontSize.md,
  },
  foodServing: {
    marginTop: 2,
    color: '#9ca3af',
    fontFamily: Fonts.regular,
    fontSize: fontSize.xs,
  },
  foodCal: {
    color: '#9ca3af',
    fontFamily: Fonts.regular,
    fontSize: fontSize.sm,
    marginRight: Spacing.md,
  },
  plusBox: {
    width: PLUS_BOX_SIZE,
    height: PLUS_BOX_SIZE,
    borderRadius: Radius.sm,
    backgroundColor: PrimarySurface.fill12,
    borderWidth: 1,
    borderColor: PrimarySurface.border35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBoxPressed: {
    opacity: 0.8,
  },
  plusBoxSelected: {
    backgroundColor: ACCENT,
    borderColor: ACCENT,
  },
});
