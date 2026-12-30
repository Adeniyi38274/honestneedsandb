'use client'

import { useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { getApiErrorMessage } from '@/lib/api'
import s from './assist.module.css'

/** One helper: what it does on the left, what it made on the right. */
export function Helper({ title, text, form, children, busy, error, plain, empty }: { title: string; text: string; form: ReactNode; children?: ReactNode; busy: boolean; error?: unknown; plain?: boolean; empty: string }) {
  return (
    <section className={s.helper}>
      <div>
        <h2>{title}</h2>
        <p className={a.lead}>{text}</p>
        {form}
        {!!error && (
          <p className={a.problem} role="alert">
            {getApiErrorMessage(error, 'We couldn’t get an answer. Try again in a moment.')}
          </p>
        )}
      </div>
      <div className={s.sheet} data-busy={busy || undefined} aria-live="polite" aria-busy={busy}>
        <div key={busy ? 'busy' : children ? 'made' : 'empty'}>
          {busy ? (
            <div className={s.lines} role="status">
              <span className="sr-only">Working on it</span>
              {[92, 100, 84, 96, 58].map((w) => (
                <i key={w} style={{ width: `${w}%` }} />
              ))}
            </div>
          ) : children ? (
            <>
              {plain && <p className={s.plain}>The AI isn’t available right now, so this is a general answer.</p>}
              {children}
            </>
          ) : (
            <p className={a.soft}>{empty}</p>
          )}
        </div>
      </div>
    </section>
  )
}

export function CopyBlock({ label, text }: { label: string; text?: string }) {
  const [state, setState] = useState<'' | 'done' | 'failed'>('')
  if (!text) return null
  return (
    <div className={s.block}>
      <div>
        <h3>{label}</h3>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setState('done')
            } catch {
              setState('failed')
            }
            setTimeout(() => setState(''), 2000)
          }}
        >
          {state === 'done' ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />} {state === 'done' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : 'Copy'}
        </button>
      </div>
      <p>{text}</p>
    </div>
  )
}
