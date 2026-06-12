import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { signOut } from '../firebase/auth';
import { ROOT_ROUTES } from '../navigation/routeNames';
import { Spacing } from '../theme/spacing';
import { Colors } from '../theme/colors';
import { fontFamily, Typography } from '../theme/typography';

const SPLASH_MS = 2000;

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    signOut().catch(() => {});

    const timer = setTimeout(() => {
      navigation.replace(ROOT_ROUTES.LANDING);
    }, SPLASH_MS);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Text style={styles.logo}>X FITNESS</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
  },
  logo: {
    color: Colors.primary,
    fontSize: Typography.logo,
    fontFamily: fontFamily.heavy,
    letterSpacing: 2,
  },
});
