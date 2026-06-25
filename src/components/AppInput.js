import React, { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors } from '../theme/colors';
import { Layout } from '../theme/layout';
import { Radius } from '../theme/radius';
import { SemanticColors } from '../theme/semanticColors';
import { Spacing } from '../theme/spacing';
import { Fonts, fontFamily, Typography } from '../theme/typography';
import { moderateScale } from '../utils/scaling';

const AppInput = forwardRef(function AppInput(
  {
    label,
    error,
    containerStyle,
    inputStyle,
    labelStyle,
    errorStyle,
    ...rest
  },
  ref,
) {
  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={[styles.label, labelStyle]}>{label}</Text>
      ) : null}

      <TextInput
        ref={ref}
        style={[styles.input, error && styles.inputError, inputStyle]}
        placeholderTextColor={Colors.textDim}
        {...rest}
      />

      {error ? (
        <Text style={[styles.error, errorStyle]}>{error}</Text>
      ) : null}
    </View>
  );
});

export default AppInput;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    color: Colors.text,
    fontSize: Typography.md,
    fontFamily: fontFamily.semibold,
    marginBottom: Spacing.sm,
    includeFontPadding: false,
  },
  input: {
    height: Layout.inputHeight,
    backgroundColor: Colors.backgroundSurface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    color: Colors.text,
    fontFamily: Fonts.regular,
    fontSize: Typography.lg,
    paddingHorizontal: Spacing.lg,
    includeFontPadding: false,
  },
  inputError: {
    borderColor: SemanticColors.error,
  },
  error: {
    color: SemanticColors.error,
    fontSize: Typography.md,
    fontFamily: fontFamily.regular,
    marginTop: Spacing.sm,
    lineHeight: moderateScale(20),
    includeFontPadding: false,
  },
});
