export type RootStackParamList = {
  Splash: undefined;
  Landing: undefined;
  Login: undefined;
  /** Main app: bottom tabs (see ROOT_ROUTES.MAIN → "Dashboard") */
  Dashboard: undefined;
};

export type MealFoodSearchParams = {
  mealId: string;
  mealLabel: string;
  goalCalories: number;
};

export type HomeStackParamList = {
  HomeMain: undefined;
  MealFoodSearch: MealFoodSearchParams;
};

export type MainTabParamList = {
  Home: undefined;
  Training: undefined;
  Add: undefined;
  Nutrition: undefined;
  Account: undefined;
};
