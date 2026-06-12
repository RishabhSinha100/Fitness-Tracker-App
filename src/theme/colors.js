/**
 * App color palette — change `primary` (and `primaryRgb`) to retheme the whole app.
 *
 * `primaryRgb` must match `primary` (comma-separated R, G, B).
 * Example: primary '#ef5102' → primaryRgb '239, 81, 2'
 */
export const Colors = {
  primary: '#FA8112',
  primaryRgb: '239, 81, 2',
 
  background: '#000000',
  backgroundCard: '#121212',
  backgroundSurface: '#111111',
  backgroundElevated: '#1c1c1c',
  /**
   * Home sheet = trackerCard (#141414). Track Food + health card = trackerCardInner (#080808).
   */
  trackerCard: '#0D0D0D',
  trackerCardInner: '#080808',
  trackerCardRaised: '#1a1a1a',

  text: '#ffffff',
  textMuted: '#9ca3af',
  textDim: '#6b7280',

  border: '#302d2d',
  borderSubtle: '#252525',
  borderMuted: '#2a2a2a',
  borderDark: '#1a1a1a',
  borderInput: '#1f1f1f',
};

/** Health tracker ring / icon accents (not the brand primary). */
export const TrackerColors = {
  green: '#22c55e',
  blue: '#3b82f6',
  yellow: '#eab308',
};

/** @deprecated Use Colors.primary */
export const ACCENT = Colors.primary;

export function primaryAlpha(opacity) {
  return `rgba(${Colors.primaryRgb}, ${opacity})`;
}

/** Common primary tints derived from primaryRgb */
export const PrimarySurface = {
  fill12: primaryAlpha(0.12),
  fill18: primaryAlpha(0.18),
  border35: primaryAlpha(0.35),
};
