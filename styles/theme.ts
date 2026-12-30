/**
 * Design System Theme
 * Central location for all design tokens: colors, typography, spacing, shadows, etc.
 * Used throughout the application for consistency and maintainability
 */

import { COLORS, SHADOWS, fonts } from './tokens'

export const colors = {
  primary: COLORS.PRIMARY,
  primaryLight: COLORS.PRIMARY_LIGHT,
  primaryDark: COLORS.PRIMARY_DARK,
  primaryBg: COLORS.PRIMARY_BG,

  secondary: COLORS.SECONDARY,
  secondaryLight: COLORS.SECONDARY_LIGHT,
  secondaryDark: COLORS.SECONDARY_DARK,
  secondaryBg: COLORS.SECONDARY_BG,

  accent: COLORS.ACCENT,
  accentLight: COLORS.ACCENT_LIGHT,
  accentDark: COLORS.ACCENT_DARK,
  accentBg: COLORS.ACCENT_BG,

  success: COLORS.SUCCESS,
  successLight: COLORS.SUCCESS_LIGHT,
  successDark: COLORS.SUCCESS_DARK,
  successBg: COLORS.SUCCESS_BG,

  error: COLORS.ERROR,
  errorLight: COLORS.ERROR_LIGHT,
  errorDark: COLORS.ERROR_DARK,
  errorBg: COLORS.ERROR_BG,

  warning: COLORS.WARNING,
  warningLight: COLORS.WARNING_LIGHT,
  warningDark: COLORS.WARNING_DARK,
  warningBg: COLORS.WARNING_BG,

  info: COLORS.INFO,
  infoLight: COLORS.INFO_LIGHT,
  infoDark: COLORS.INFO_DARK,
  infoBg: COLORS.INFO_BG,

  bg: COLORS.BG,
  surface: COLORS.SURFACE,
  text: COLORS.TEXT,
  mutedText: COLORS.MUTED_TEXT,
  muted: COLORS.MUTED,
  border: COLORS.BORDER,
  divider: COLORS.DIVIDER,
  disabled: COLORS.DISABLED,

  overlay: COLORS.OVERLAY,
  overlayLight: COLORS.OVERLAY_LIGHT,
  overlayDark: COLORS.OVERLAY_DARK,
};

export const typography = {
  // Font families
  fonts: {
    body: fonts.text,
    display: fonts.display,
    mono: fonts.text,
  },

  // Font sizes (responsive scale: xs to 4xl)
  sizes: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
  },

  // Font weights
  weights: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },

  // Line heights
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },

  // Letter spacing
  letterSpacing: {
    tight: '-0.01em',
    normal: '0em',
    wide: '0.025em',
  },
};

export const spacing = {
  // Spacing scale in rem (0 to 16, 0.25rem increments)
  0: '0',
  1: '0.25rem',    // 4px
  2: '0.5rem',     // 8px
  3: '0.75rem',    // 12px
  4: '1rem',       // 16px
  5: '1.25rem',    // 20px
  6: '1.5rem',     // 24px
  7: '1.75rem',    // 28px
  8: '2rem',       // 32px
  9: '2.25rem',    // 36px
  10: '2.5rem',    // 40px
  12: '3rem',      // 48px
  16: '4rem',      // 64px
};

export const borderRadius = {
  none: '0',
  xs: '0.125rem',    // 2px
  sm: '0.25rem',     // 4px
  base: '0.375rem', // 6px
  md: '0.5rem',      // 8px
  lg: '0.75rem',     // 12px
  xl: '1rem',        // 16px
  full: '9999px',
};

export const shadows = {
  none: SHADOWS.NONE,
  xs: SHADOWS.XS,
  sm: SHADOWS.SM,
  md: SHADOWS.MD,
  lg: SHADOWS.LG,
  xl: SHADOWS.XL,
  focus: SHADOWS.FOCUS,
};

export const breakpoints = {
  xs: '0px',
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
};

export const mediaQueries = {
  // Up (min-width)
  up: {
    xs: `@media (min-width: ${breakpoints.xs})`,
    sm: `@media (min-width: ${breakpoints.sm})`,
    md: `@media (min-width: ${breakpoints.md})`,
    lg: `@media (min-width: ${breakpoints.lg})`,
    xl: `@media (min-width: ${breakpoints.xl})`,
  },
  // Down (max-width)
  down: {
    xs: `@media (max-width: 639px)`,
    sm: `@media (max-width: 767px)`,
    md: `@media (max-width: 1023px)`,
    lg: `@media (max-width: 1279px)`,
    xl: `@media (max-width: 1919px)`,
  },
};

export const transitions = {
  fast: '150ms ease-in-out',
  base: '200ms ease-in-out',
  slow: '300ms ease-in-out',
};

// Combine all theme exports
export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  breakpoints,
  mediaQueries,
  transitions,
};

export default theme;
