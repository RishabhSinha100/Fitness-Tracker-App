import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { Spacing } from '../theme/spacing';
import { fontFamily, fontSize } from '../theme/typography';

export default function ScreenTemplate({ title }) {
  const { contentTop, contentBottom } = useLayoutInsets({
    headerSpacing: Spacing.lg,
  });

  return (
    <View
      style={[
        styles.container,
        { paddingTop: contentTop, paddingBottom: contentBottom },
      ]}
    >
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing['2xl'],
    backgroundColor: '#000000',
  },
  title: {
    fontSize: fontSize['5xl'],
    fontFamily: fontFamily.bold,
    color: '#ffffff',
    textAlign: 'center',
  },
});
