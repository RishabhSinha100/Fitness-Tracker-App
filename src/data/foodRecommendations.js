/**
 * Food recommendation categories for the Nutrition tab.
 * `foodIds` reference `foods/{id}` documents in Firestore.
 */

/**
 * @typedef {'protein' | 'fiber' | 'calories' | 'fats' | 'carbs'} NutrientKey
 */

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   emoji: string,
 *   subtitle?: string,
 *   foodIds: string[],
 *   primary?: { key: NutrientKey, label: string },
 *   secondary?: { key: NutrientKey, label: string },
 * }} FoodRecommendationCategory
 */

/** @type {FoodRecommendationCategory[]} */
export const FOOD_RECOMMENDATION_CATEGORIES = [
  {
    id: 'high_protein',
    title: 'High Protein Foods',
    emoji: '💪',
    foodIds: [
      'chicken_breast',
      'egg',
      'paneer',
      'tofu',
      'greek_yogurt',
      'fish',
      'soy_chunks',
      'lentils',
    ],
    primary: { key: 'protein', label: 'Protein' },
    secondary: { key: 'calories', label: 'Calories' },
  },
  {
    id: 'high_fiber',
    title: 'High Fiber Foods',
    emoji: '🌾',
    foodIds: [
      'oats',
      'apple',
      'broccoli',
      'beans',
      'chia_seeds',
      'pear',
      'brown_rice',
    ],
    primary: { key: 'fiber', label: 'Fiber' },
    secondary: { key: 'calories', label: 'Calories' },
  },
  {
    id: 'low_calorie',
    title: 'Low Calorie Foods',
    emoji: '🔥',
    foodIds: [
      'cucumber',
      'tomato',
      'lettuce',
      'watermelon',
      'mushrooms',
      'spinach',
    ],
    primary: { key: 'calories', label: 'Calories' },
  },
  {
    id: 'high_energy',
    title: 'High Energy Foods',
    emoji: '⚡',
    subtitle: 'Good for gym users.',
    foodIds: ['banana', 'peanut_butter', 'dates', 'rice', 'potato', 'oats'],
    primary: { key: 'calories', label: 'Calories' },
    secondary: { key: 'carbs', label: 'Carbs' },
  },
  {
    id: 'healthy_fats',
    title: 'Healthy Fats',
    emoji: '❤️',
    foodIds: ['almonds', 'walnuts', 'avocado', 'peanuts', 'olive_oil'],
    primary: { key: 'fats', label: 'Fats' },
    secondary: { key: 'calories', label: 'Calories' },
  },
  {
    id: 'weight_loss',
    title: 'Weight Loss Foods',
    emoji: '🥗',
    foodIds: [
      'egg',
      'greek_yogurt',
      'oats',
      'chicken_breast',
      'salad',
      'broccoli',
    ],
    primary: { key: 'calories', label: 'Calories' },
    secondary: { key: 'protein', label: 'Protein' },
  },
  {
    id: 'muscle_gain',
    title: 'Muscle Gain Foods',
    emoji: '🏋️',
    foodIds: [
      'paneer',
      'chicken_breast',
      'rice',
      'egg',
      'milk',
      'banana',
      'peanut_butter',
    ],
    primary: { key: 'protein', label: 'Protein' },
    secondary: { key: 'calories', label: 'Calories' },
  },
  {
    id: 'vegetarian_protein',
    title: 'Vegetarian Protein Sources',
    emoji: '🌱',
    foodIds: [
      'paneer',
      'tofu',
      'soy_chunks',
      'lentils',
      'chickpeas',
      'milk',
      'greek_yogurt',
    ],
    primary: { key: 'protein', label: 'Protein' },
    secondary: { key: 'calories', label: 'Calories' },
  },
];
