import { TAB_ROUTES } from './routeNames';

/**
 * Fixed tab order — pager index 0..4 maps to direction-aware horizontal transitions.
 * Higher index = swipe/tab animates right → left (new page from the right).
 */
export const TAB_ORDER = Object.freeze([
  TAB_ROUTES.HOME,
  TAB_ROUTES.TRAINING,
  TAB_ROUTES.ADD,
  TAB_ROUTES.NUTRITION,
  TAB_ROUTES.ACCOUNT,
]);

export function getTabIndex(routeName) {
  const index = TAB_ORDER.indexOf(routeName);
  return index === -1 ? 0 : index;
}
