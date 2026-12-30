/**
 * Honest Need design tokens. This file is the single source of color and type
 * for the app; every other theme file derives from it. The same values are
 * mirrored as CSS variables in styles/globals.css.
 *
 * White carries the page. Each color has one job:
 *   green  main actions, links, focus, selected items
 *   gold   earning, rewards, highlights, things waiting (always with ink text)
 *   ink    text and dark panels
 *   red    errors and deleting only
 */
export const brand = {
  green: '#0B5E3F',
  greenDeep: '#074029',
  greenSoft: '#3E8F6E',
  mist: '#E3EFE7',

  gold: '#FFC233',
  goldBright: '#FFD367',
  goldLight: '#FFF4D6',
  goldInk: '#7A5200',

  ink: '#15201A',
  inkLight: '#1E2B24',
  inkMid: '#2A3930',
  inkBorder: '#3A4A41',
  body: '#3D4A42',
  soft: '#4D5A52',
  muted: '#5F6E65',
  mutedOnInk: '#A9B8AF',

  white: '#FFFFFF',
  paper: '#F4F7F3',
  paperDeep: '#E6ECE6',
  line: '#D9E1DB',
  offWhite: '#EDF3EE',

  success: '#16794A',
  successLight: '#DFF2E6',
  red: '#B3261E',
  redDeep: '#8C1D17',
  redLight: '#FBE9E7',
} as const

/** Fonts are loaded once in app/layout.js. */
export const fonts = {
  display: "var(--font-display), 'Segoe UI', sans-serif",
  text: "var(--font-text), 'Segoe UI', sans-serif",
} as const

/** Ordered chart colors: told apart by lightness as well as hue. */
export const chartColors = ['#0B5E3F', '#FFC233', '#7DB89C', '#15201A', '#C2703D', '#A9B8AF'] as const

/**
 * Role names used by the dashboard-style screens. The names are historical:
 * `blue` is the main action color and `amber` is the highlight.
 */
export const tk = {
  ink: brand.ink,
  inkLight: brand.inkLight,
  inkMid: brand.inkMid,
  inkBorder: brand.inkBorder,
  mutedOnInk: brand.mutedOnInk,
  canvas: brand.paper,
  canvasDeep: brand.paperDeep,
  border: brand.line,
  white: brand.white,
  offWhite: brand.offWhite,
  muted: brand.muted,
  body: brand.body,
  heading: brand.ink,
  amber: brand.gold,
  amberLight: brand.goldLight,
  amberMid: brand.goldBright,
  amberDark: brand.goldInk,
  green: brand.success,
  greenLight: brand.successLight,
  red: brand.red,
  redLight: brand.redLight,
  blue: brand.green,
  blueDark: brand.greenDeep,
  blueLight: brand.mist,
} as const

/* Colors */
export const COLORS = {
  PRIMARY: brand.green,
  PRIMARY_LIGHT: brand.greenSoft,
  PRIMARY_DARK: brand.greenDeep,
  PRIMARY_BG: brand.mist,

  SECONDARY: brand.ink,
  SECONDARY_LIGHT: brand.inkMid,
  SECONDARY_DARK: brand.inkLight,
  SECONDARY_BG: brand.paperDeep,

  ACCENT: brand.gold,
  ACCENT_LIGHT: brand.goldBright,
  ACCENT_DARK: brand.goldInk,
  ACCENT_BG: brand.goldLight,

  SUCCESS: brand.success,
  SUCCESS_LIGHT: '#9FD3B5',
  SUCCESS_DARK: '#0F5C37',
  SUCCESS_BG: brand.successLight,

  ERROR: brand.red,
  ERROR_LIGHT: '#EDB4AF',
  ERROR_DARK: brand.redDeep,
  ERROR_BG: brand.redLight,

  WARNING: brand.goldInk,
  WARNING_LIGHT: '#F2D48A',
  WARNING_DARK: '#5E3F00',
  WARNING_BG: brand.goldLight,

  INFO: brand.green,
  INFO_LIGHT: '#B5D3C3',
  INFO_DARK: brand.greenDeep,
  INFO_BG: brand.mist,

  BG: brand.paper,
  BACKGROUND: brand.paper,
  SURFACE: brand.white,
  TEXT: brand.ink,
  MUTED_TEXT: brand.muted,
  MUTED: '#8A988F',
  BORDER: brand.line,
  DIVIDER: '#C6D1C9',
  DISABLED: brand.paperDeep,

  OVERLAY: 'rgba(21, 32, 26, 0.55)',
  OVERLAY_LIGHT: 'rgba(21, 32, 26, 0.25)',
  OVERLAY_DARK: 'rgba(21, 32, 26, 0.78)',
}

/* Typography */
export const TYPOGRAPHY = {
  FONT_BODY: fonts.text,
  FONT_DISPLAY: fonts.display,
  FONT_MONO: fonts.text,

  SIZE_XS: '0.75rem',
  SIZE_SM: '0.875rem',
  SIZE_BASE: '1rem',
  SIZE_LG: '1.125rem',
  SIZE_XL: '1.25rem',
  SIZE_2XL: '1.5rem',
  SIZE_3XL: '1.875rem',
  SIZE_4XL: '2.25rem',

  WEIGHT_LIGHT: 300,
  WEIGHT_NORMAL: 400,
  WEIGHT_MEDIUM: 500,
  WEIGHT_SEMIBOLD: 600,
  WEIGHT_BOLD: 700,
  WEIGHT_EXTRABOLD: 800,

  LINE_HEIGHT_TIGHT: 1.2,
  LINE_HEIGHT_NORMAL: 1.5,
  LINE_HEIGHT_RELAXED: 1.75,
  LINE_HEIGHT_LOOSE: 2,

  LETTER_SPACING_TIGHT: '-0.01em',
  LETTER_SPACING_NORMAL: '0em',
  LETTER_SPACING_WIDE: '0.025em',
};

/* Spacing */
export const SPACING = {
  0: '0',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  7: '1.75rem',
  8: '2rem',
  9: '2.25rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
};

/* Border Radius */
export const BORDER_RADIUS = {
  NONE: '0',
  XS: '0.125rem',
  SM: '0.25rem',
  BASE: '0.375rem',
  MD: '0.625rem',
  LG: '0.875rem',
  XL: '1.25rem',
  FULL: '9999px',
};

/* Shadows: tinted with ink and pulled under the object, like the landing page */
export const SHADOWS = {
  NONE: 'none',
  XS: '0 1px 2px rgba(21, 32, 26, 0.05)',
  SM: '0 1px 3px rgba(21, 32, 26, 0.08)',
  MD: '0 14px 24px -16px rgba(21, 32, 26, 0.35)',
  LG: '0 24px 40px -24px rgba(21, 32, 26, 0.42)',
  XL: '0 34px 60px -30px rgba(21, 32, 26, 0.5)',
  FOCUS: '0 0 0 3px rgba(11, 94, 63, 0.32)',
};

/* Breakpoints */
export const BREAKPOINTS = {
  XS: '0px',
  SM: '640px',
  MD: '768px',
  LG: '1024px',
  XL: '1280px',
};

/* Media Queries */
export const MEDIA_QUERIES = {
  UP_XS: '@media (min-width: 0px)',
  UP_SM: '@media (min-width: 640px)',
  UP_MD: '@media (min-width: 768px)',
  UP_LG: '@media (min-width: 1024px)',
  UP_XL: '@media (min-width: 1280px)',

  DOWN_XS: '@media (max-width: 639px)',
  DOWN_SM: '@media (max-width: 767px)',
  DOWN_MD: '@media (max-width: 1023px)',
  DOWN_LG: '@media (max-width: 1279px)',
  DOWN_XL: '@media (max-width: 1919px)',
};

/* Transitions */
export const TRANSITIONS = {
  FAST: '150ms ease-out',
  BASE: '200ms ease-out',
  SLOW: '350ms cubic-bezier(0.2, 0.8, 0.2, 1)',
};

/* Size Variants */
export const SIZES = {
  XS: 'xs',
  SM: 'sm',
  MD: 'md',
  LG: 'lg',
  XL: 'xl',
};

/* Button Variants */
export const BUTTON_VARIANTS = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  OUTLINE: 'outline',
  GHOST: 'ghost',
};

/* Badge Variants */
export const BADGE_VARIANTS = {
  DEFAULT: 'default',
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info',
};

/* Status Colors Map */
export const STATUS_COLORS = {
  SUCCESS: COLORS.SUCCESS,
  ERROR: COLORS.ERROR,
  WARNING: COLORS.WARNING,
  INFO: COLORS.INFO,
  PRIMARY: COLORS.PRIMARY,
};
