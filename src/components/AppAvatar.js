import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Colors } from '../theme/colors';
import { fontFamily } from '../theme/typography';
import { moderateScale } from '../utils/scaling';

const SIZES = {
  sm: moderateScale(32),
  md: moderateScale(48),
  lg: moderateScale(64),
};

function initialsFromName(name) {
  if (!name?.trim()) {
    return '?';
  }

  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AppAvatar({
  name,
  imageUri,
  size = 'md',
  style,
  textStyle,
}) {
  const dimension = typeof size === 'number' ? size : SIZES[size] ?? SIZES.md;
  const initials = useMemo(() => initialsFromName(name), [name]);
  const fontSize = dimension * 0.34;

  return (
    <View
      style={[
        styles.avatar,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        },
        style,
      ]}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={[
            styles.image,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            { fontSize, lineHeight: fontSize * 1.15 },
            textStyle,
          ]}
        >
          {initials}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: Colors.trackerCardInner,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initials: {
    color: Colors.primary,
    fontFamily: fontFamily.heavy,
    includeFontPadding: false,
  },
});
