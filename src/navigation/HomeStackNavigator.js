import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import AllDayFoodEatenScreen from '../screens/AllDayFoodEatenScreen';
import HomeScreen from '../screens/HomeScreen';
import MealFoodSearchScreen from '../screens/MealFoodSearchScreen';
import WaterTrackerScreen from '../screens/WaterTrackerScreen';
import { HOME_STACK_ROUTES } from './routeNames';

const Stack = createNativeStackNavigator();

export default function HomeStackNavigator() {
  return (
    <Stack.Navigator
      initialRouteName={HOME_STACK_ROUTES.HOME_MAIN}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#000000' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name={HOME_STACK_ROUTES.HOME_MAIN}
        component={HomeScreen}
      />
      <Stack.Screen
        name={HOME_STACK_ROUTES.MEAL_FOOD_SEARCH}
        component={MealFoodSearchScreen}
      />
      <Stack.Screen
        name={HOME_STACK_ROUTES.ALL_DAY_FOOD_EATEN}
        component={AllDayFoodEatenScreen}
      />
      <Stack.Screen
        name={HOME_STACK_ROUTES.WATER_TRACKER}
        component={WaterTrackerScreen}
      />
    </Stack.Navigator>
  );
}
