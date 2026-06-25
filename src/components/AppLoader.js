import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '../theme/colors';

export default function AppLoader({
  color = Colors.primary,
  size = 'large',
  fullScreen = false,
  style,
  ...rest
}) {
  return (
    <View
      style={[
        fullScreen ? styles.fullScreen : styles.inline,
        style,
      ]}
    >
      <ActivityIndicator color={color} size={size} {...rest} />
    </View>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inline: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
