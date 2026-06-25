import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const Breakpoints = {
  isSmall: width < 360,
  isMedium: width >= 360 && width < 430,
  isLarge: width >= 430,
  isTablet: width >= 768,
};
