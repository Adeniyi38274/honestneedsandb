'use client'

import { useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { paymentDetails, type PaymentMethod } from '@/utils/paymentMethods'
import s from './detail.module.css'

interface PaymentDirectoryProps {
  paymentMethods: PaymentMethod[]
  creatorName: string
  /** When given, each method can be chosen, and the chosen one opens. */
  onMethodSelect?: (method: PaymentMethod) => void
  selected?: PaymentMethod | null
}

function Value({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <p className={s.payValue}>
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        }}
      >
        {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
        <span className="sr-only"> {label}</span>
      </button>
    </p>
  )
}

function Details({ method, creatorName }: { method: PaymentMethod; creatorName: string }) {
  const d = paymentDetails(method)
  if (!d.handle) return <p className={s.quiet}>{creatorName} hasn’t added the details for this yet. Choose another way, or message them.</p>
  return (
    <div className={s.payDetails}>
      <div>
        <Value label={d.sensitive ? 'Account number' : `${d.label} details`} value={d.handle} />
        {d.extra.map((x) => (
          <Value key={x.label} label={x.label} value={x.value} />
        ))}
        {d.link && (
          <a href={d.link} target="_blank" rel="noopener noreferrer" className={s.link}>
            Open {d.label} <ExternalLink size={16} aria-hidden />
          </a>
        )}
      </div>
      {d.link && (
        <figure>
          <QRCodeSVG value={d.link} size={112} level="M" />
          <figcaption>Scan with your phone</figcaption>
        </figure>
      )}
    </div>
  )
}

/** The ways a creator accepts money, straight from giver to receiver. */
export function PaymentDirectory({ paymentMethods, creatorName, onMethodSelect, selected }: PaymentDirectoryProps) {
  if (!paymentMethods?.length) return <p className={s.quiet}>No payment methods have been added yet.</p>

  if (onMethodSelect)
    return (
      <div className={s.pay} role="radiogroup" aria-label="Ways to pay">
        {paymentMethods.map((m, i) => {
          const on = selected === m
          return (
            <div key={i} data-on={on || undefined}>
              <label>
                <input type="radio" name="payment-method" checked={on} onChange={() => onMethodSelect(m)} />
                <i aria-hidden />
                {paymentDetails(m).label}
              </label>
              {on && <Details method={m} creatorName={creatorName} />}
            </div>
          )
        })}
      </div>
    )

  return (
    <ul className={s.payList}>
      {paymentMethods.map((m, i) => {
        const d = paymentDetails(m)
        return (
          <li key={i}>
            {d.sensitive || !d.handle ? (
              <p className={s.payValue}>
                <span>
                  <small>{d.label}</small>
                  <strong>Shown when you donate</strong>
                </span>
              </p>
            ) : (
              <Value label={d.label} value={d.handle} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
