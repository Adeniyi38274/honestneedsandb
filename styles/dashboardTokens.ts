/**
 * Shared motion and the `tk` palette for the dashboard-style screens.
 * Colors live in styles/tokens.ts; fonts are loaded once in app/layout.js.
 */

import { keyframes } from 'styled-components'

export { tk } from './tokens'

/** Kept so existing screens can render it; fonts and resets are global now. */
export const DashboardGlobalStyle = () => null

// ─── Animations ───────────────────────────────────────────────────────────────

export const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`

export const fadeDown = keyframes`
  from { opacity: 0; transform: translateY(-8px); }
  to   { opacity: 1; transform: translateY(0); }
`

export const countUp = keyframes`
  from { opacity: 0; transform: scale(0.85); }
  to   { opacity: 1; transform: scale(1); }
`

export const barGrow = keyframes`
  from { width: 0%; }
  to   { width: var(--bar-w); }
`

export const shimmer = keyframes`
  0%   { background-position: -600px 0; }
  100% { background-position: 600px 0; }
`

export const spin = keyframes`
  to { transform: rotate(360deg); }
`
