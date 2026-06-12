import React, { useCallback } from 'react';
import { Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ROOT_ROUTES } from '../navigation/routeNames';
import { fontFamily, Typography } from '../theme/typography';
import { Radius, Spacing, verticalScale } from '../theme/spacing';
import { Colors } from '../theme/colors';
import { moderateScale, scale as horizontalScale } from '../utils/scaling';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

export default function LandingScreen({ navigation }) {
  const scale = useSharedValue(1);

  const handleContinue = useCallback(() => {
    navigation.replace(ROOT_ROUTES.LOGIN);
  }, [navigation]);

  React.useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.05, {
          duration: 900,
          easing: Easing.inOut(Easing.ease),
        }),
        withTiming(1, {
          duration: 900,
          easing: Easing.inOut(Easing.ease),
        }),
      ),
      -1,
      true,
    );
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.topCircle} />

      <View style={[styles.star, { top: height * 0.15, left: 40 }]} />
      <View style={[styles.star, { top: height * 0.24, right: 50 }]} />
      <View style={[styles.star, { top: height * 0.32, left: 80 }]} />
      <View style={[styles.star, { top: height * 0.18, right: 120 }]} />

      <Animated.View entering={FadeInDown.duration(1000)} style={[styles.imageWrapper, animatedStyle]}>
        <Image source={require('../assets/pngwing.png')} style={styles.image} resizeMode="contain" />
      </Animated.View>

      <Animated.Text entering={FadeIn.duration(1500)} style={styles.title}>
        X FITNESS
      </Animated.Text>

      <Animated.Text entering={FadeIn.duration(1800)} style={styles.subtitle}>
        TRAIN • POWER • TRANSFORM
      </Animated.Text>

      <Pressable
        style={styles.button}
        onPress={handleContinue}
      >
        <Text style={styles.buttonText}>Continue</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.screen,
  },
  topCircle: {
    position: 'absolute',
    top: verticalScale(-122),
    width: horizontalScale(525),
    height: horizontalScale(525),
    borderRadius: horizontalScale(525),
    backgroundColor: '#111111',
  },
  star: {
    position: 'absolute',
    width: moderateScale(6),
    height: moderateScale(6),
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
  },
  imageWrapper: {
    width: horizontalScale(244),
    height: horizontalScale(244),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: verticalScale(32),
  },
  image: {
    width: '100%',
    height: '100%',
  },
  title: {
    color: Colors.primary,
    fontSize: Typography.display,
    fontFamily: fontFamily.heavy,
    letterSpacing: 2,
  },
  subtitle: {
    marginTop: Spacing.md,
    color: '#9ca3af',
    fontSize: Typography.sm,
    letterSpacing: 2,
    marginBottom: verticalScale(65),
    textAlign: 'center',
  },
  button: {
    width: '96%',
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: Radius.lg,
    alignItems: 'center',
    position: 'absolute',
    bottom: verticalScale(25),
  },
  buttonText: {
    color: '#fff',
    fontSize: Typography.button,
    fontFamily: fontFamily.semibold,
  },
});
