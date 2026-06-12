import React, { useCallback, useEffect } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';

import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import { TAB_PRELOAD_DELAYS } from '../hooks/useDeferredMount';
import { HOME_STACK_ROUTES, TAB_ROUTES } from './routeNames';
import { Colors } from '../theme/colors';
import { fontFamily, fontSize } from '../theme/typography';
import { Spacing } from '../theme/spacing';
import { moderateScale } from '../utils/scaling';

const ACCENT = Colors.primary;
const TAB_BAR_CONTENT_HEIGHT = moderateScale(76);

const TAB_ANDROID_RIPPLE =
  Platform.OS === 'android'
    ? {
        color: 'rgba(255, 255, 255, 0.12)',
        borderless: true,
        radius: 26,
        foreground: false,
      }
    : undefined;

function TabIcon({ routeName, focused, color, size }) {
  if (routeName === TAB_ROUTES.ADD) {
    return (
      <View style={[styles.addFab, focused && styles.addFabFocused]}>
        <Icon name="add" size={28} color="#ffffff" />
      </View>
    );
  }

  let iconName = 'ellipse';

  if (routeName === TAB_ROUTES.HOME) {
    iconName = 'home';
  } else if (routeName === TAB_ROUTES.TRAINING) {
    iconName = 'barbell';
  } else if (routeName === TAB_ROUTES.NUTRITION) {
    iconName = 'nutrition';
  } else if (routeName === TAB_ROUTES.ACCOUNT) {
    iconName = 'person';
  }

  return <Icon name={iconName} size={size} color={color} />;
}

function isHomeStackFullScreenRoute(tabState) {
  const homeRoute = tabState.routes.find((route) => route.name === TAB_ROUTES.HOME);
  const homeStackState = homeRoute?.state;
  if (!homeStackState?.routes?.length) {
    return false;
  }

  const activeHomeRoute = homeStackState.routes[homeStackState.index ?? 0];
  return (
    activeHomeRoute?.name === HOME_STACK_ROUTES.MEAL_FOOD_SEARCH ||
    activeHomeRoute?.name === HOME_STACK_ROUTES.ALL_DAY_FOOD_EATEN
  );
}

/**
 * Custom bottom bar for the horizontal pager (material top tabs + tabBarPosition bottom).
 */
export default function CustomBottomTabBar({ state, navigation, descriptors }) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 0);
  const { interactionsEnabled } = useHomeBootstrap();
  const onHomeTab = state.index === 0;
  const tabsLocked = onHomeTab && !interactionsEnabled;
  const hideTabBar = isHomeStackFullScreenRoute(state);

  if (hideTabBar) {
    return null;
  }

  /** Preload Add only after Home has settled — never preload Training on first launch */
  useEffect(() => {
    if (
      typeof navigation.preload !== 'function' ||
      state.index !== 0
    ) {
      return undefined;
    }

    const timer = setTimeout(() => {
      navigation.preload(TAB_ROUTES.ADD);
    }, TAB_PRELOAD_DELAYS.add);

    return () => clearTimeout(timer);
  }, [navigation, state.index]);

  const onTabPress = useCallback(
    (route, focused) => {
      if (tabsLocked) {
        return;
      }

      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!focused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    },
    [navigation, tabsLocked],
  );

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: bottomInset, height: TAB_BAR_CONTENT_HEIGHT + bottomInset },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;

        const activeTint = options.tabBarActiveTintColor ?? ACCENT;
        const inactiveTint = options.tabBarInactiveTintColor ?? '#ffffff';
        const color = focused ? activeTint : inactiveTint;

        const showLabel =
          options.tabBarShowLabel !== false && typeof label === 'string';

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            testID={options.tabBarButtonTestID}
            onPress={() => onTabPress(route, focused)}
            disabled={tabsLocked}
            android_ripple={tabsLocked ? undefined : TAB_ANDROID_RIPPLE}
            style={({ pressed }) => [
              styles.tabButton,
              tabsLocked && styles.tabButtonLocked,
              pressed && !tabsLocked && styles.tabButtonPressed,
            ]}
          >
            <TabIcon
              routeName={route.name}
              focused={focused}
              color={color}
              size={24}
            />
            {showLabel ? (
              <Text style={[styles.label, { color }]}>{label}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export const TAB_BAR_HEIGHT = TAB_BAR_CONTENT_HEIGHT;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#0b0b0b',
    borderTopColor: '#302d2d',
    borderTopWidth: 1,
    paddingTop: Spacing.sm,
    overflow: 'visible',
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  tabButtonPressed: {
    opacity: 0.72,
  },
  tabButtonLocked: {
    opacity: 0.45,
  },
  label: {
    fontSize: fontSize.xs,
    fontFamily: fontFamily.semibold,
    marginTop: Spacing.xs,
  },
  addFab: {
    width: moderateScale(50),
    height: moderateScale(50),
    borderRadius: moderateScale(25),
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 8,
  },
  addFabFocused: {
    backgroundColor: '#ff6a22',
  },
});
