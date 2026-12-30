/**
 * Logo hues plus the profile/badge token shapes. Everyday UI color comes from
 * styles/tokens.ts; the raw logo swatches are only for artwork.
 */
import { colors as base } from './theme'
import { brand } from './tokens'

// ── Raw logo hues (the source swatches) ────────────────────────────────
export const logoSwatches = {
  needBlue: '#29ABE2',       // "Need" wordmark
  needBlueDeep: '#1C7FB8',
  honestYellow: '#FFC20E',   // "Honest" wordmark
  honestOrange: '#F7931E',   // wordmark shading / gift
  bannerGreen: '#4CAF1F',    // "Get Your Needs Filled!" banner
  bannerGreenDeep: '#3A8417',
  heartRed: '#FF3B5C',       // heart icon
  megentaPink: '#E91E8C',    // megaphone / music note
  skyCloud: '#EAF6FD',       // clouds / sky behind
  sunGold: '#FFD23F',        // sun
} as const;

// ── Semantic tokens (same keys as theme.ts colors, plus a few extras) ──
export const colors = {
  ...base,
  love: brand.red,
  loveLight: '#D9776E',
  loveDark: brand.redDeep,
  loveBg: brand.redLight,
  surfaceAlt: brand.paperDeep,
} as const;

export const gradients = {
  rainbow: 'linear-gradient(90deg, #0B5E3F 0%, #3E8F6E 45%, #FFC233 100%)',
  sky: `linear-gradient(135deg, ${brand.green} 0%, ${brand.greenDeep} 100%)`,
  sunrise: `linear-gradient(135deg, ${brand.goldBright} 0%, ${brand.gold} 100%)`,
  growth: `linear-gradient(135deg, ${brand.greenSoft} 0%, ${brand.green} 100%)`,
  warmth: 'linear-gradient(135deg, #D9776E 0%, #B3261E 100%)',
  glassSky: 'linear-gradient(160deg, rgba(255,255,255,0.9) 0%, rgba(227,239,231,0.6) 100%)',
} as const;

// ── Trust / verification badge colors (per backend verification_badges) ─
export const badgeColors = {
  email_verified: { fg: '#0B5E3F', bg: '#E3EFE7', label: 'Email Verified' },
  phone_verified: { fg: '#16794A', bg: '#DFF2E6', label: 'Phone Verified' },
  identity_verified: { fg: '#7A5200', bg: '#FFF4D6', label: 'ID Verified' },
  community_verified: { fg: '#0B5E3F', bg: '#E3EFE7', label: 'Community Verified' },
  nonprofit_verified: { fg: '#15201A', bg: '#E6ECE6', label: 'Nonprofit Verified' },
  // Identity tiers
  identity_basic: { fg: '#0B5E3F', bg: '#E3EFE7', label: 'ID+ Verified' },
  identity_premium: { fg: '#7A5200', bg: '#FFF4D6', label: 'ID+ Premium' },
} as const;

// ── Gamification level theming (maps to backend LEVELS 1-6) ────────────
export const levelThemes: Record<number, { color: string; gradient: string; glow: string }> = {
  1: { color: brand.greenSoft, gradient: gradients.growth, glow: 'rgba(11,94,63,0.25)' },
  2: { color: brand.green, gradient: gradients.sky, glow: 'rgba(11,94,63,0.3)' },
  3: { color: brand.gold, gradient: gradients.sunrise, glow: 'rgba(255,194,51,0.35)' },
  4: { color: brand.red, gradient: gradients.warmth, glow: 'rgba(179,38,30,0.3)' },
  5: { color: brand.ink, gradient: 'linear-gradient(135deg,#3A4A41 0%,#15201A 100%)', glow: 'rgba(21,32,26,0.35)' },
  6: { color: brand.gold, gradient: gradients.rainbow, glow: 'rgba(255,194,51,0.4)' },
};

// ── Trust-score → color scale (0-100) ──────────────────────────────────
export function trustScoreColor(score: number): string {
  if (score >= 80) return colors.success;
  if (score >= 50) return colors.primary;
  if (score >= 25) return colors.accent;
  return colors.muted;
}

export const honestNeed = {
  swatches: logoSwatches,
  colors,
  gradients,
  badgeColors,
  levelThemes,
  trustScoreColor,
};

export default honestNeed;
