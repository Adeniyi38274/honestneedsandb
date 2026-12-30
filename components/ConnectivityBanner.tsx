'use client'

import styled, { keyframes } from 'styled-components'
import { WifiOff, AlertTriangle, ServerCrash, RefreshCw, X } from 'lucide-react'
import { useConnectivityStore } from '@/store/connectivityStore'
import { brand, SHADOWS } from '@/styles/tokens'

const arrive = keyframes`from { opacity: 0; transform: perspective(700px) translateY(20px) rotateX(-40deg); }`

const TONE_STYLES = {
  offline: brand.goldBright,
  warning: brand.goldBright,
  error: '#F3A59E',
} as const

// Floats at the bottom left, clear of the header, the round buttons on the
// right, and the bottom bar on phones.
const Bar = styled.div`
  position: fixed;
  left: 24px;
  bottom: 24px;
  z-index: 9000;
  width: min(440px, calc(100vw - 48px));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 4px 14px;
  padding: 16px 12px 16px 18px;
  border-radius: 16px;
  background: ${brand.ink};
  color: #fff;
  box-shadow: ${SHADOWS.XL};
  transform-origin: 50% 100%;
  animation: ${arrive} 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);

  strong { font-weight: 600; }
  p { margin: 2px 0 0; font-size: 0.9375rem; line-height: 1.45; color: ${brand.mutedOnInk}; }
  button { min-height: 44px; border: 0; border-radius: 10px; background: none; color: inherit; font-weight: 600; cursor: pointer; }
  button:focus-visible { outline: 3px solid ${brand.gold}; }

  @media (max-width: 1023px) {
    left: 12px;
    bottom: 12px;
    width: min(440px, calc(100vw - 96px));
    body:has([data-bottom-nav]) & { bottom: calc(96px + env(safe-area-inset-bottom, 0px)); }
  }
  @media (prefers-reduced-motion: reduce) { animation: none; }
`

const Retry = styled.button`
  grid-column: 2;
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: -10px;
  padding: 0 10px;
  &:hover { background: ${brand.inkMid}; }
`

const Dismiss = styled.button`
  grid-column: 3;
  grid-row: 1;
  display: grid;
  place-items: center;
  width: 44px;
  margin: -10px 0 0;
  &:hover { background: ${brand.inkMid}; }
`

const ICONS = {
  'browser-offline': WifiOff,
  'network-error': AlertTriangle,
  timeout: AlertTriangle,
  'server-error': ServerCrash,
} as const

/**
 * Global, app-wide connectivity/error banner. Replaces page-local
 * "Failed to load data, please try again" messages — every page gets the
 * same plain-language explanation of what's wrong and what to do about it.
 */
export default function ConnectivityBanner() {
  const { reason, copy, dismissed, dismiss } = useConnectivityStore()

  if (!reason || !copy || dismissed) return null

  const Icon = ICONS[reason]
  const browserOffline = reason === 'browser-offline'

  return (
    <Bar role="status" aria-live="polite">
      <Icon size={22} color={TONE_STYLES[copy.tone]} aria-hidden />
      <div>
        <strong>{copy.title}</strong>
        <p>{copy.message}</p>
      </div>
      {!browserOffline && (
        <>
          <Dismiss onClick={dismiss} aria-label="Dismiss">
            <X size={20} />
          </Dismiss>
          <Retry onClick={() => window.location.reload()}>
            <RefreshCw size={18} aria-hidden /> Try again
          </Retry>
        </>
      )}
    </Bar>
  )
}
