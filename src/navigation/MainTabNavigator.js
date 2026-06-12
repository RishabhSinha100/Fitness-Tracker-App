import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import React from 'react';
import { StyleSheet } from 'react-native';

import AddScreen from '../screens/AddScreen';
import ProfileScreen from '../screens/ProfileScreen';
import NutritionScreen from '../screens/NutritionScreen';
import TrackScreen from '../screens/TrackScreen';
import { HomeBootstrapProvider } from '../context/HomeBootstrapContext';
import CustomBottomTabBar from './CustomBottomTabBar';
import HomeStackNavigator from './HomeStackNavigator';
import { HOME_STACK_ROUTES, TAB_ROUTES } from './routeNames';

const Tab = createMaterialTopTabNavigator();

/**
 * Horizontal pager tabs (react-native-tab-view / PagerView under the hood).
 *
 * - Direction-aware slides: higher index = R→L, lower index = L→R
 * - Swipe between tabs + custom bottom bar (tabBarPosition="bottom")
 * - lazy: true on every tab — only the active tab mounts (Home first on login)
 *
 * Home uses swipeEnabled: false to avoid fighting the bottom sheet drag.
 */
export default function MainTabNavigator() {
  return (
    <HomeBootstrapProvider>
      <Tab.Navigator
        initialRouteName={TAB_ROUTES.HOME}
        tabBarPosition="bottom"
        tabBar={(props) => <CustomBottomTabBar {...props} />}
        style={styles.navigator}
        screenOptions={{
          swipeEnabled: true,
          animationEnabled: true,
          lazy: true,
          lazyPreloadDistance: 0,
          sceneStyle: styles.scene,
        }}
      >
      <Tab.Screen
        name={TAB_ROUTES.HOME}
        component={HomeStackNavigator}
        options={({ route }) => {
          const focusedRoute =
            getFocusedRouteNameFromRoute(route) ?? HOME_STACK_ROUTES.HOME_MAIN;
          const onHomeFullScreen =
            focusedRoute === HOME_STACK_ROUTES.MEAL_FOOD_SEARCH ||
            focusedRoute === HOME_STACK_ROUTES.ALL_DAY_FOOD_EATEN ||
            focusedRoute === HOME_STACK_ROUTES.WATER_TRACKER;

          return {
            title: 'Home',
            tabBarLabel: 'Home',
            lazy: true,
            swipeEnabled: !onHomeFullScreen,
            tabBarStyle: onHomeFullScreen ? { display: 'none' } : undefined,
          };
        }}
      />

      <Tab.Screen
        name={TAB_ROUTES.TRAINING}
        component={TrackScreen}
        options={{
          title: 'Training',
          tabBarLabel: 'Training',
          lazyPreloadDistance: 0,
        }}
      />

      <Tab.Screen
        name={TAB_ROUTES.ADD}
        component={AddScreen}
        options={{
          title: 'Add',
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: 'Add',
          tabBarActiveTintColor: '#ffffff',
          lazy: true,
        }}
      />

      <Tab.Screen
        name={TAB_ROUTES.NUTRITION}
        component={NutritionScreen}
        options={{
          title: 'Nutrition',
          tabBarLabel: 'Nutrition',
          lazy: true,
        }}
      />

      <Tab.Screen
        name={TAB_ROUTES.ACCOUNT}
        component={ProfileScreen}
        options={{
          title: 'Account',
          tabBarLabel: 'Account',
          lazy: true,
        }}
      />
      </Tab.Navigator>
    </HomeBootstrapProvider>
  );
}

const styles = StyleSheet.create({
  navigator: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scene: {
    backgroundColor: '#000000',
  },
});
