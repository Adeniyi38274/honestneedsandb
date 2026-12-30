/**
 * Design System Tokens
 * Centralized configuration for colors, typography, spacing, and other design variables
 */

import { COLORS, SHADOWS, fonts } from '@/styles/tokens'

export const colors = {
  primary: COLORS.PRIMARY,
  primaryLight: COLORS.PRIMARY_LIGHT,
  primaryDark: COLORS.PRIMARY_DARK,
  primaryBg: COLORS.PRIMARY_BG,
  secondary: COLORS.SECONDARY,
  secondaryLight: COLORS.SECONDARY_LIGHT,
  secondaryDark: COLORS.SECONDARY_DARK,
  accent: COLORS.ACCENT,
  accentLight: COLORS.ACCENT_LIGHT,
  accentDark: COLORS.ACCENT_DARK,
  background: COLORS.BG,
  surface: COLORS.SURFACE,
  text: COLORS.TEXT,
  textMuted: COLORS.MUTED_TEXT,
  border: COLORS.BORDER,
  error: COLORS.ERROR,
  errorLight: COLORS.ERROR_BG,
  errorDark: COLORS.ERROR_DARK,
  success: COLORS.SUCCESS,
  successLight: COLORS.SUCCESS_BG,
  warning: COLORS.WARNING,
  warningLight: COLORS.WARNING_BG,
  info: COLORS.INFO,
  infoLight: COLORS.INFO_BG,
}

export const typography = {
  fontFamily: fonts.text,
  displayFamily: fonts.display,
  fontSize: {
    xs: '0.75rem', // 12px
    sm: '0.875rem', // 14px
    base: '1rem', // 16px
    lg: '1.125rem', // 18px
    xl: '1.25rem', // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '1.875rem', // 30px
    '4xl': '2.25rem', // 36px
  },
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },
}

export const spacing = {
  0: '0',
  1: '0.25rem', // 4px
  2: '0.5rem', // 8px
  3: '0.75rem', // 12px
  4: '1rem', // 16px
  5: '1.25rem', // 20px
  6: '1.5rem', // 24px
  8: '2rem', // 32px
  10: '2.5rem', // 40px
  12: '3rem', // 48px
  16: '4rem', // 64px
  20: '5rem', // 80px
  24: '6rem', // 96px
}

export const shadows = {
  none: SHADOWS.NONE,
  sm: SHADOWS.XS,
  base: SHADOWS.SM,
  md: SHADOWS.MD,
  lg: SHADOWS.LG,
  xl: SHADOWS.XL,
}

export const borderRadius = {
  none: '0',
  sm: '0.25rem', // 4px
  base: '0.375rem', // 6px
  md: '0.5rem', // 8px
  lg: '0.75rem', // 12px
  xl: '1rem', // 16px
  '2xl': '1.5rem', // 24px
  full: '9999px',
}

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
}

export const mediaQueries = {
  sm: `(min-width: ${breakpoints.sm})`,
  md: `(min-width: ${breakpoints.md})`,
  lg: `(min-width: ${breakpoints.lg})`,
  xl: `(min-width: ${breakpoints.xl})`,
  '2xl': `(min-width: ${breakpoints['2xl']})`,
  smDown: `(max-width: ${parseInt(breakpoints.sm) - 1}px)`,
  mdDown: `(max-width: ${parseInt(breakpoints.md) - 1}px)`,
  lgDown: `(max-width: ${parseInt(breakpoints.lg) - 1}px)`,
}

export const transitions = {
  fast: '150ms ease-in-out',
  base: '200ms ease-in-out',
  slow: '300ms ease-in-out',
}

export const theme = {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
  breakpoints,
  mediaQueries,
  transitions,
}

export default theme
