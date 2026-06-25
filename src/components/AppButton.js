import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { Colors } from '../theme/colors';
import { Layout } from '../theme/layout';
import { Radius } from '../theme/radius';
import { Spacing } from '../theme/spacing';
import { fontFamily, Typography } from '../theme/typography';

const VARIANTS = {
  primary: {
    container: {
      backgroundColor: Colors.primary,
    },
    text: {
      color: Colors.text,
    },
    spinner: Colors.text,
  },
  secondary: {
    container: {
      backgroundColor: Colors.backgroundElevated,
      borderWidth: 1,
      borderColor: Colors.border,
    },
    text: {
      color: Colors.text,
    },
    spinner: Colors.text,
  },
  ghost: {
    container: {
      backgroundColor: 'transparent',
    },
    text: {
      color: Colors.primary,
    },
    spinner: Colors.primary,
  },
};

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  ...rest
}) {
  const tokens = VARIANTS[variant] ?? VARIANTS.primary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        tokens.container,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={tokens.spinner} />
      ) : (
        <Text style={[styles.text, tokens.text, textStyle]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: Layout.buttonHeight,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  text: {
    fontSize: Typography.button,
    fontFamily: fontFamily.semibold,
    includeFontPadding: false,
  },
  disabled: {
    opacity: 0.75,
  },
  pressed: {
    opacity: 0.88,
  },
});
