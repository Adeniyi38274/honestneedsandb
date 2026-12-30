'use client'

/**
 * Page kit behind the rewards, giveaways, business and volunteer screens.
 * Colors and type come from styles/tokens.ts, so these screens follow the
 * landing page.
 */

import React from 'react'
import styled, { css, keyframes } from 'styled-components'
import { brand, tk } from '@/styles/tokens'

export { tk }

/** Kept for screens that still render it; fonts load once in app/layout.js. */
export const DashboardFonts = () => null

// ─── Animations ────────────────────────────────────────────────────────────────

export const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`

export const barGrow = keyframes`
  from { width: 0%; }
  to   { width: var(--bar-w); }
`

const shimmer = keyframes`
  0%   { background-position: -600px 0; }
  100% { background-position: 600px 0; }
`

// ─── Page Shell ────────────────────────────────────────────────────────────────

const PageShell = styled.div`
  width: 100%;
  min-height: calc(100dvh - var(--header-h));
  background: ${tk.canvas};
  color: ${tk.body};
`

/** Page wrapper on the light paper canvas. */
export function Page({ children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <>
      <PageShell {...rest}>{children}</PageShell>
    </>
  )
}

export const Container = styled.div`
  max-width: 1240px;
  margin: 0 auto;
  padding: clamp(28px, 4vw, 52px) clamp(16px, 4vw, 48px) 80px;
`

// ─── Page header ───────────────────────────────────────────────────────────────
// Two sheets lean beside the title. They fan out on arrival and fold flat as
// the header scrolls away.

const deal = keyframes`from { opacity: 0; transform: perspective(900px) rotateY(-70deg) rotateZ(0deg); }`
const lieDown = keyframes`to { rotate: x 62deg; translate: 0 40px; }`

export const Hero = styled.section`
  position: relative;
  overflow: hidden;
  background: ${tk.white};
  padding: clamp(36px, 6vw, 84px) max(clamp(16px, 4vw, 48px), calc(50% - 572px));

  > * { position: relative; z-index: 1; }

  &::before,
  &::after {
    content: '';
    position: absolute;
    z-index: 0;
    top: 50%;
    width: clamp(120px, 13vw, 180px);
    aspect-ratio: 3 / 4;
    margin-top: calc(clamp(120px, 13vw, 180px) * -0.62);
    border-radius: 18px;
    transform-origin: 50% 100%;
  }
  &::before {
    right: max(clamp(110px, 14vw, 210px), calc(50% - 440px));
    background: ${brand.mist};
    transform: perspective(900px) rotateY(-24deg) rotateZ(-8deg);
  }
  &::after {
    right: max(28px, calc(50% - 572px));
    background: ${brand.gold};
    transform: perspective(900px) rotateY(-24deg) rotateZ(6deg);
  }

  @media (prefers-reduced-motion: no-preference) {
    &::before { animation: ${deal} 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
    &::after { animation: ${deal} 0.8s 0.1s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }

    @supports (animation-timeline: view()) {
      &::before,
      &::after {
        animation-name: ${deal}, ${lieDown};
        animation-duration: 0.8s, auto;
        animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1), linear;
        animation-fill-mode: backwards, forwards;
        animation-timeline: auto, view();
        animation-range: normal, exit 0% exit 100%;
      }
    }
  }

  @media (max-width: 900px) {
    background: ${brand.mist};
    border-radius: 0 0 26px 26px;
    padding-right: 96px;
    &::before { display: none; }
    &::after { top: auto; bottom: -34px; right: -26px; width: 104px; margin: 0; }
  }
`

export const HeroTitle = styled.h1`
  margin: 0 0 14px;
  max-width: 13em;
  font-size: clamp(2.25rem, 5vw, 4rem);
  line-height: 1;
  letter-spacing: -0.045em;
  color: ${tk.heading};
`

export const HeroSubtitle = styled.p`
  max-width: 1144px;
  margin: 0;
  font-size: clamp(1.0625rem, 1.5vw, 1.1875rem);
  line-height: 1.55;
  color: ${brand.soft};

  @media (min-width: 901px) { padding-right: 46%; }
`

// ─── Section Title ─────────────────────────────────────────────────────────────

export const SectionTitle = styled.h2`
  margin: 0 0 1.25rem;
  font-size: clamp(1.375rem, 2.2vw, 1.75rem);
  letter-spacing: -0.03em;
  color: ${tk.heading};
`

// ─── Card ──────────────────────────────────────────────────────────────────────

export const Card = styled.div`
  background: ${tk.white};
  border-radius: 18px;
  padding: clamp(18px, 2.4vw, 26px);
  box-shadow: 0 0 0 1px ${tk.border};
  animation: ${fadeUp} 0.5s ease backwards;
`

// ─── Layout helpers ────────────────────────────────────────────────────────────

export const Grid = styled.div<{ $min?: string }>`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(${(p) => p.$min || '280px'}, 1fr));
  gap: 1.25rem;
`

const GAP_MAP: Record<number, string> = {
  1: '0.25rem', 2: '0.5rem', 3: '0.75rem', 4: '1rem',
  5: '1.25rem', 6: '1.5rem', 8: '2rem',
}

export const Row = styled.div<{ $gap?: number; $wrap?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${(p) => GAP_MAP[p.$gap ?? 3] ?? '0.75rem'};
  flex-wrap: ${(p) => (p.$wrap ? 'wrap' : 'nowrap')};
`

// ─── Form controls ─────────────────────────────────────────────────────────────

const control = css`
  min-height: 48px;
  padding: 10px 14px;
  border: 1.5px solid #c6d1c9;
  border-radius: 10px;
  font-size: 1rem;
  color: ${tk.heading};
  background: ${tk.white};
  transition: border-color 140ms, box-shadow 140ms;
  &::placeholder { color: ${tk.muted}; }
  &:focus-visible {
    outline: none;
    border-color: ${tk.blue};
    box-shadow: 0 0 0 3px rgba(11, 94, 63, 0.25);
  }
`

export const Input = styled.input`
  ${control}
  width: 100%;
`

export const Textarea = styled.textarea`
  ${control}
  width: 100%;
  min-height: 112px;
  resize: vertical;
`

export const Select = styled.select`
  ${control}
  width: auto;
  max-width: 100%;
  cursor: pointer;
`

export const Label = styled.label`
  display: block;
  font-size: 1rem;
  font-weight: 600;
  color: ${tk.heading};
  margin-bottom: 0.4rem;
`

export const Field = styled.div`
  margin-bottom: 1rem;
`

// ─── Button ────────────────────────────────────────────────────────────────────

const BUTTON_LOOK = {
  primary: `background: ${tk.blue}; color: ${tk.white}; &:hover:not(:disabled) { background: ${tk.blueDark}; }`,
  outline: `background: transparent; color: ${tk.heading}; box-shadow: inset 0 0 0 2px #c6d1c9; &:hover:not(:disabled) { box-shadow: inset 0 0 0 2px ${tk.blue}; }`,
  danger: `background: ${tk.red}; color: ${tk.white}; &:hover:not(:disabled) { background: ${brand.redDeep}; }`,
  ghost: `background: transparent; color: ${tk.blue}; &:hover:not(:disabled) { background: ${tk.blueLight}; }`,
}

export const Button = styled.button<{ $variant?: 'primary' | 'outline' | 'danger' | 'ghost' }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 46px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  font-size: 1rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s, box-shadow 0.2s, transform 0.15s;

  ${(p) => BUTTON_LOOK[p.$variant ?? 'primary']}

  &:active:not(:disabled) { transform: scale(0.98); }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`

// ─── Badge ─────────────────────────────────────────────────────────────────────

export const Badge = styled.span<{ $tone?: 'success' | 'warning' | 'error' | 'info' | 'muted' }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.3;
  ${(p) => {
    const map = {
      success: `background:${tk.greenLight};color:${tk.green};`,
      warning: `background:${tk.amberLight};color:${tk.amberDark};`,
      error:   `background:${tk.redLight};color:${tk.red};`,
      info:    `background:${tk.blueLight};color:${tk.blue};`,
      muted:   `background:${tk.canvasDeep};color:${tk.muted};`,
    }
    return map[p.$tone ?? 'muted']
  }}
`

// ─── Text helpers ──────────────────────────────────────────────────────────────

export const Muted = styled.p`
  color: ${tk.muted};
  font-size: 1rem;
  line-height: 1.55;
  margin: 0;
`

export const Empty = styled.div`
  grid-column: 1 / -1;
  text-align: center;
  padding: 4rem 2rem;
  background: ${tk.white};
  border-radius: 18px;
  color: ${tk.muted};
  font-size: 1.0625rem;
`

export const StatValue = styled.div`
  font-family: var(--font-display), sans-serif;
  font-size: clamp(1.875rem, 3vw, 2.5rem);
  font-weight: 600;
  letter-spacing: -0.035em;
  color: ${tk.heading};
  line-height: 1;
`

export const StatLabel = styled.div`
  font-size: 1rem;
  color: ${tk.muted};
  margin-top: 0.5rem;
`

// ─── Skeleton ──────────────────────────────────────────────────────────────────

export const SkeletonLine = styled.div<{ $w?: string; $h?: string }>`
  width: ${(p) => p.$w || '100%'};
  height: ${(p) => p.$h || '12px'};
  background: linear-gradient(90deg, ${tk.canvasDeep} 25%, ${tk.border} 50%, ${tk.canvasDeep} 75%);
  background-size: 600px 100%;
  animation: ${shimmer} 1.5s infinite linear;
  border-radius: 100px;
`

// ─── Formatting helpers (unchanged behaviour) ──────────────────────────────────

export function formatCents(cents: number | undefined | null): string {
  return `$${((cents ?? 0) / 100).toFixed(2)}`
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString()
}

export function humanize(value: string | undefined | null): string {
  if (!value) return ''
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

const STATUS_TONE: Record<string, 'success' | 'warning' | 'error' | 'info' | 'muted'> = {
  verified: 'success', active: 'success', approved: 'success', accepted: 'success',
  completed: 'success', fulfilled: 'success', open: 'success',
  claimed: 'info', shipped: 'info', redeemed: 'info', drawing_complete: 'info',
  pending: 'warning', pending_claim: 'warning', needs_more_info: 'warning',
  draft: 'muted', unverified: 'muted', closed: 'muted', hidden: 'muted', withdrawn: 'muted',
  rejected: 'error', expired: 'error', cancelled: 'error', suspended: 'error',
}

export function statusTone(status: string): 'success' | 'warning' | 'error' | 'info' | 'muted' {
  return STATUS_TONE[status] ?? 'muted'
}
