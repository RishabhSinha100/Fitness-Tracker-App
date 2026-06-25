import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors } from '../theme/colors';
import { Radius } from '../theme/radius';
import { Shadows } from '../theme/shadows';
import { Spacing } from '../theme/spacing';

export default function AppCard({
  children,
  elevated = false,
  padding = Spacing.lg,
  style,
  ...rest
}) {
  return (
    <View
      style={[
        styles.card,
        elevated && Shadows.md,
        { padding },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.backgroundCard,
    borderWidth: 1,
    borderColor: Colors.borderInput,
    borderRadius: Radius.lg,
  },
});
