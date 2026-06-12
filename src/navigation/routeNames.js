/**
 * Single source of truth for navigation route names.
 * Import these instead of hard-coded strings.
 */

export const ROOT_ROUTES = Object.freeze({
  SPLASH: 'Splash',
  LANDING: 'Landing',
  LOGIN: 'Login',
  /**
   * Bottom-tab shell (Home, Training, Add, Nutrition, Account).
   * Route key stays "Dashboard" so older resets / deep links keep working.
   */
  MAIN: 'Dashboard',
});

export const TAB_ROUTES = Object.freeze({
  HOME: 'Home',
  TRAINING: 'Training',
  ADD: 'Add',
  NUTRITION: 'Nutrition',
  ACCOUNT: 'Account',
});

/** Stack inside the Home tab (meal picker → food search). */
export const HOME_STACK_ROUTES = Object.freeze({
  HOME_MAIN: 'HomeMain',
  MEAL_FOOD_SEARCH: 'MealFoodSearch',
  ALL_DAY_FOOD_EATEN: 'AllDayFoodEaten',
  WATER_TRACKER: 'WaterTracker',
});
