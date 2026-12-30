'use client'

import { useEffect } from 'react'
import { isChunkLoadError, reloadOnceForChunkError } from '@/lib/chunkReload'

/**
 * Global error boundary.
 *
 * `app/error.tsx` only catches errors thrown *inside* a route segment. Errors
 * thrown by the root layout subtree (header, providers, persistent widgets)
 * are only caught here. Without this file such errors render a blank page.
 *
 * global-error replaces the root layout entirely, so it must render its own
 * <html>/<body> and cannot use the app's styled-components registry — hence
 * the inline styles.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    if (isChunkLoadError(error)) {
      reloadOnceForChunkError()
      return
    }
    console.error('Global application error:', error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          fontFamily:
            'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif',
          background: '#ffffff',
          color: '#15201a',
        }}
      >
        <div style={{ maxWidth: '28rem', width: '100%', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-0.04em', lineHeight: 1.05, marginBottom: '0.5rem' }}>
            Something went wrong
          </h1>
          <p style={{ color: '#5f6e65', marginBottom: '1.5rem' }}>
            The page didn’t open properly. Trying again usually fixes it.
          </p>
          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={() => reset()}
              style={{
                padding: '0.875rem 1.5rem',
                fontFamily: 'inherit',
                fontSize: '1rem',
                borderRadius: '10px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                color: 'white',
                background: '#0b5e3f',
              }}
            >
              Try again
            </button>
            <button
              onClick={() => {
                window.location.href = '/'
              }}
              style={{
                padding: '0.875rem 1.5rem',
                fontFamily: 'inherit',
                fontSize: '1rem',
                borderRadius: '10px',
                border: '2px solid #c6d1c9',
                cursor: 'pointer',
                fontWeight: 600,
                color: '#15201a',
                background: 'white',
              }}
            >
              Go home
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
