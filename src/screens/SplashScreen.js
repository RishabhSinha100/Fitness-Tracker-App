import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Spacing } from '../theme/spacing';
import { Colors } from '../theme/colors';
import { fontFamily, Typography } from '../theme/typography';
import { useSplashViewModel } from '../viewmodels/useSplashViewModel';

export default function SplashScreen({ navigation }) {
  useSplashViewModel(navigation);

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
