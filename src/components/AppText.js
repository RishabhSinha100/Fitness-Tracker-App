import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { Colors } from '../theme/colors';
import { SemanticColors } from '../theme/semanticColors';
import { fontFamily, Typography } from '../theme/typography';

const VARIANTS = {
  xs: Typography.xs,
  sm: Typography.sm,
  md: Typography.md,
  base: Typography.base,
  lg: Typography.lg,
  xl: Typography.xl,
  '2xl': Typography['2xl'],
  '3xl': Typography['3xl'],
  '4xl': Typography['4xl'],
  '5xl': Typography['5xl'],
  '6xl': Typography['6xl'],
  display: Typography.display,
  brand: Typography.brand,
  logo: Typography.logo,
  caption: Typography.caption,
  subtitle: Typography.subtitle,
  button: Typography.button,
};

const COLORS = {
  default: Colors.text,
  muted: Colors.textMuted,
  dim: Colors.textDim,
  primary: Colors.primary,
  success: SemanticColors.success,
  warning: SemanticColors.warning,
  error: SemanticColors.error,
  info: SemanticColors.info,
};

export default function AppText({
  variant = 'base',
  color = 'default',
  weight = 'regular',
  style,
  children,
  ...rest
}) {
  const resolvedColor = COLORS[color] ?? color;

  return (
    <Text
      style={[
        styles.base,
        {
          fontSize: VARIANTS[variant] ?? VARIANTS.base,
          fontFamily: fontFamily[weight] ?? fontFamily.regular,
          color: resolvedColor,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
