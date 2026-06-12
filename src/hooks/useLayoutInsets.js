import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT } from '../navigation/CustomBottomTabBar';
import { Spacing } from '../theme/spacing';

/**
 * Unified layout insets: device safe area + app chrome (header spacing, tab bar).
 *
 * @param {{ headerSpacing?: number }} [options]
 */
export function useLayoutInsets(options = {}) {
  const { headerSpacing = Spacing.md } = options;
  const insets = useSafeAreaInsets();
  const tabBottom = TAB_BAR_HEIGHT + Math.max(insets.bottom, 0);

  return {
    top: insets.top,
    bottom: insets.bottom,
    left: insets.left,
    right: insets.right,
    /** Safe top + spacing for custom headers (below notch / status bar). */
    contentTop: insets.top + headerSpacing,
    /** Tab bar height + home indicator / gesture area. */
    tabBottom,
    /** Scroll padding on tab screens — clears bottom tab bar. */
    contentBottom: tabBottom,
  };
}

/** @deprecated Use useLayoutInsets */
export const useInsets = useLayoutInsets;
