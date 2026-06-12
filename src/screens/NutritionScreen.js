import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { FOOD_RECOMMENDATION_CATEGORIES } from '../data/foodRecommendations';
import { getCurrentUser } from '../firebase/auth';
import {
  foodsArrayToMap,
  formatServingLabel,
  loadAllFoods,
} from '../firebase/foodFirestore';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { TAB_ROUTES } from '../navigation/routeNames';
import { Colors, PrimarySurface } from '../theme/colors';
import { Radius, Spacing } from '../theme/spacing';
import { fontSize, Fonts } from '../theme/typography';
import { moderateScale } from '../utils/scaling';

const ACCENT = Colors.primary;
const BACK_ICON_SIZE = moderateScale(24);

function formatGrams(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return '0g';
  }
  const rounded = Math.round(n * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${text}g`;
}

function formatNutrientValue(food, spec) {
  if (!spec) {
    return '—';
  }
  const value = Number(food?.[spec.key]) || 0;
  if (spec.key === 'calories') {
    return `${Math.round(value)}`;
  }
  return formatGrams(value);
}

function FoodTableRow({ food, primary, secondary }) {
  const rightParts = [];
  if (primary) {
    rightParts.push(`${primary.label}: ${formatNutrientValue(food, primary)}`);
  }
  if (secondary) {
    rightParts.push(
      `${secondary.label}: ${formatNutrientValue(food, secondary)}`,
    );
  }

  return (
    <View style={styles.tableRow}>
      <View style={styles.tableColLeftWrap}>
        <Text style={styles.tableColLeft} numberOfLines={2}>
          {food.name}
        </Text>
        <Text style={styles.tableServing} numberOfLines={2}>
          {formatServingLabel(food)}
        </Text>
      </View>
      <Text style={styles.tableColRight} numberOfLines={3}>
        {rightParts.join('\n')}
      </Text>
    </View>
  );
}

function RecommendationCategoryCard({ category, foodById }) {
  const foods = useMemo(
    () =>
      category.foodIds
        .map((id) => foodById[id])
        .filter(Boolean),
    [category.foodIds, foodById],
  );

  return (
    <View style={styles.categoryCard}>
      <View style={styles.categoryHeader}>
        <Text style={styles.categoryEmoji}>{category.emoji}</Text>
        <View style={styles.categoryTitleWrap}>
          <Text style={styles.categoryTitle} numberOfLines={2}>
            {category.title}
          </Text>
          {category.subtitle ? (
            <Text style={styles.categorySubtitle} numberOfLines={2}>
              {category.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.tableHeader}>
        <Text style={styles.tableHeaderLeft}>Food</Text>
        <Text style={styles.tableHeaderRight}>Info</Text>
      </View>

      {foods.map((food) => (
        <FoodTableRow
          key={food.id}
          food={food}
          primary={category.primary}
          secondary={category.secondary}
        />
      ))}
    </View>
  );
}

export default function NutritionScreen() {
  const navigation = useNavigation();
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.sm,
  });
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

  return (
    <View style={styles.container}>
      <View style={[styles.headerBar, { paddingTop: contentTop }]}>
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back to Home"
        >
          <Ionicons name="arrow-back" size={BACK_ICON_SIZE} color="#ffffff" />
        </Pressable>
        <View style={styles.headerTitles}>
          <Text style={styles.pageTitle}>Nutrition</Text>
          <Text style={styles.pageSubtitle}>
            Protein facts & food picks for your goals
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: contentBottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionHeading}>Protein facts</Text>
        <View style={styles.factsCard}>
          <View style={styles.tableHeader}>
            <Text style={styles.tableHeaderLeft}>Food</Text>
            <Text style={styles.tableHeaderRight}>Level</Text>
          </View>
          {proteinFacts.map((food, index) => (
            <View
              key={food.id}
              style={[
                styles.tableRow,
                index === proteinFacts.length - 1 && styles.tableRowLast,
              ]}
            >
              <View style={styles.tableColLeftWrap}>
                <Text style={styles.tableColLeft}>{food.name}</Text>
                <Text style={styles.tableServing}>
                  {formatServingLabel(food)}
                </Text>
              </View>
              <View
                style={[
                  styles.proteinBadge,
                  food.proteinLevel === 'Moderate Protein' &&
                    styles.proteinBadgeModerate,
                ]}
              >
                <Text style={styles.proteinBadgeText}>{food.proteinLevel}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionHeading}>🍽️ Food recommendations</Text>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={ACCENT} />
          </View>
        ) : (
          <View style={styles.recommendationGrid}>
            {FOOD_RECOMMENDATION_CATEGORIES.map((category) => (
              <View key={category.id} style={styles.gridCell}>
                <RecommendationCategoryCard
                  category={category}
                  foodById={foodById}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: Spacing.content,
    paddingBottom: Spacing.md,
  },
  backButton: {
    width: moderateScale(40),
    height: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -Spacing.sm,
    marginRight: Spacing.sm,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  headerTitles: {
    flex: 1,
    paddingTop: Spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.content,
  },
  pageTitle: {
    color: '#ffffff',
    fontFamily: Fonts.bold,
    fontSize: fontSize['2xl'],
    marginBottom: Spacing.xs,
  },
  pageSubtitle: {
    color: Colors.textMuted,
    fontFamily: Fonts.regular,
    fontSize: fontSize.sm,
  },
  sectionHeading: {
    color: '#ffffff',
    fontFamily: Fonts.semibold,
    fontSize: fontSize.lg,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  factsCard: {
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  tableHeaderLeft: {
    flex: 1,
    color: Colors.textDim,
    fontFamily: Fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableHeaderRight: {
    flex: 1,
    textAlign: 'right',
    color: Colors.textDim,
    fontFamily: Fonts.semibold,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderSubtle,
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  tableColLeftWrap: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  tableColLeft: {
    color: '#ffffff',
    fontFamily: Fonts.medium,
    fontSize: fontSize.sm,
  },
  tableServing: {
    marginTop: 2,
    color: Colors.textMuted,
    fontFamily: Fonts.regular,
    fontSize: fontSize.xs,
  },
  tableColRight: {
    flex: 1,
    textAlign: 'right',
    color: Colors.textMuted,
    fontFamily: Fonts.regular,
    fontSize: fontSize.xs,
    lineHeight: moderateScale(16),
  },
  proteinBadge: {
    alignSelf: 'flex-end',
    backgroundColor: PrimarySurface.fill18,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderColor: PrimarySurface.border35,
    maxWidth: '52%',
  },
  proteinBadgeModerate: {
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderColor: 'rgba(59, 130, 246, 0.35)',
  },
  proteinBadgeText: {
    color: ACCENT,
    fontFamily: Fonts.semibold,
    fontSize: fontSize.xs,
    textAlign: 'right',
  },
  loadingWrap: {
    paddingVertical: Spacing['2xl'],
    alignItems: 'center',
  },
  recommendationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCell: {
    width: '48.5%',
    marginBottom: Spacing.md,
  },
  categoryCard: {
    flex: 1,
    backgroundColor: Colors.trackerCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    minHeight: moderateScale(160),
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  categoryEmoji: {
    fontSize: moderateScale(18),
    marginRight: Spacing.xs,
    marginTop: 1,
  },
  categoryTitleWrap: {
    flex: 1,
  },
  categoryTitle: {
    color: '#ffffff',
    fontFamily: Fonts.semibold,
    fontSize: fontSize.sm,
    lineHeight: moderateScale(18),
  },
  categorySubtitle: {
    marginTop: 2,
    color: Colors.textMuted,
    fontFamily: Fonts.regular,
    fontSize: fontSize.xs,
    lineHeight: moderateScale(14),
  },
});
