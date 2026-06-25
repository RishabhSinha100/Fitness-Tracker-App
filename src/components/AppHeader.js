import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { Colors } from '../theme/colors';
import { Layout } from '../theme/layout';
import { Radius } from '../theme/radius';
import { Spacing } from '../theme/spacing';
import { fontFamily, Typography } from '../theme/typography';
import { moderateScale } from '../utils/scaling';

const BACK_ICON_SIZE = moderateScale(24);
const SIDE_WIDTH = moderateScale(40);

export default function AppHeader({
  title,
  onBack,
  right,
  paddingTop = 0,
  style,
  titleStyle,
}) {
  return (
    <View style={[styles.section, { paddingTop }, style]}>
      <View style={styles.row}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.sideButton,
              pressed && styles.sideButtonPressed,
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={BACK_ICON_SIZE} color={Colors.text} />
          </Pressable>
        ) : (
          <View style={styles.sideSpacer} />
        )}

        <Text style={[styles.title, titleStyle]} numberOfLines={1}>
          {title}
        </Text>

        {right ? (
          <View style={styles.sideSlot}>{right}</View>
        ) : (
          <View style={styles.sideSpacer} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    minHeight: Layout.headerHeight,
    paddingHorizontal: Spacing.screen,
    paddingBottom: Spacing.md,
    justifyContent: 'flex-end',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sideButton: {
    width: SIDE_WIDTH,
    height: SIDE_WIDTH,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideButtonPressed: {
    opacity: 0.7,
  },
  sideSpacer: {
    width: SIDE_WIDTH,
  },
  sideSlot: {
    width: SIDE_WIDTH,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    color: Colors.text,
    fontSize: Typography['2xl'],
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(24),
    textAlign: 'center',
    includeFontPadding: false,
  },
});
