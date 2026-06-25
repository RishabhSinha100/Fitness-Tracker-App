import { moderateScale, scale, verticalScale } from '../utils/scaling';

export { Radius } from './radius';

/** Horizontal screen gutter (~6% on 375pt baseline) */
export const screenPadding = scale(22);

export const Spacing = {
  xxs: moderateScale(2),
  xs: moderateScale(4),
  sm: moderateScale(8),
  md: moderateScale(12),
  base: moderateScale(14),
  lg: moderateScale(16),
  xl: moderateScale(20),
  '2xl': moderateScale(24),
  '3xl': moderateScale(28),
  '4xl': moderateScale(32),
  screen: screenPadding,
  content: moderateScale(18),
};

export { verticalScale, scale };
