import { Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const Device = {
  small: width < 360,
  medium: width >= 360 && width < 430,
  large: width >= 430,
};
