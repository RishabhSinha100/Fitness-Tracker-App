import {
  DarkTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

import LandingScreen from '../screens/LandingScreen';
import LoginScreen from '../screens/LoginScreen';
import SplashScreen from '../screens/SplashScreen';
import { Colors } from '../theme/colors';
import MainTabNavigator from './MainTabNavigator';
import { ROOT_ROUTES } from './routeNames';

const Stack = createNativeStackNavigator();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.primary,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    border: Colors.border,
    notification: Colors.primary,
  },
};

/**
 * Root flow: Splash → Landing → Login → Dashboard (bottom tabs; see ROOT_ROUTES.MAIN).
 */
export default function AppNavigator() {
  return (
    <NavigationContainer theme={navigationTheme}>

      <Stack.Navigator
        initialRouteName={ROOT_ROUTES.SPLASH}
        screenOptions={{
          headerStyle: {
            backgroundColor: Colors.background,
          },

          headerTintColor: Colors.text,

          headerTitleStyle: {
            color: Colors.text,
          },

          contentStyle: {
            backgroundColor: Colors.background,
          },

          animation: 'slide_from_right',
        }}
      >

        <Stack.Screen
          name={ROOT_ROUTES.SPLASH}
          component={SplashScreen}
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name={ROOT_ROUTES.LANDING}
          component={LandingScreen}
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name={ROOT_ROUTES.LOGIN}
          component={LoginScreen}
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />

        <Stack.Screen
          name={ROOT_ROUTES.MAIN}
          component={MainTabNavigator}
          options={{
            headerShown: false,
            gestureEnabled: false,
            animation: 'slide_from_right',
          }}
        />

      </Stack.Navigator>

    </NavigationContainer>
  );
}
