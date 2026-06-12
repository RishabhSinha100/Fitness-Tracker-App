import { moderateScale } from '../utils/scaling';

/** Linked font files in assets/fonts (see react-native.config.js). */
export const Fonts = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  semiBold: 'Poppins-SemiBold',
  bold: 'Poppins-Bold',
};

/**
 * Lighter Poppins mapping for all screens (one step down per token).
 * Use as `fontFamily` in styles — numeric fontWeight is ignored with custom fonts.
 */
export const fontFamily = {
  regular: Fonts.regular,
  medium: Fonts.regular,
  semibold: Fonts.medium,
  bold: Fonts.medium,
  heavy: Fonts.medium,
};

/** @deprecated Use fontFamily */
export const fontWeight = fontFamily;

/** Scaled typography — use across all screens */
export const Typography = {
  xs: moderateScale(10),
  sm: moderateScale(11),
  md: moderateScale(12),
  base: moderateScale(13),
  lg: moderateScale(14),
  xl: moderateScale(15),
  '2xl': moderateScale(16),
  '3xl': moderateScale(19),
  '4xl': moderateScale(21),
  '5xl': moderateScale(24),
  '6xl': moderateScale(26),
  display: moderateScale(30),
  brand: moderateScale(27),
  logo: moderateScale(32),
  caption: moderateScale(12),
  subtitle: moderateScale(15),
  button: moderateScale(14),
};

/** @deprecated Use Typography — kept for existing imports */
export const fontSize = Typography;
