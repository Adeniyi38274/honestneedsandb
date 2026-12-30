'use client'

import { useState } from 'react'
import { ArrowUpRight, Check, Copy } from 'lucide-react'
import s from './landing.module.css'

const METHODS = [
  { name: 'PayPal', handle: 'jbowser727@gmail.com', href: 'https://paypal.me/jbowser727' },
  { name: 'Venmo', handle: '@HonestNeed', href: 'https://venmo.com/HonestNeed' },
  { name: 'Cash App', handle: '$jbowser727', href: 'https://cash.app/$jbowser727' },
  { name: 'Zelle', handle: '209-622-9391', copy: '2096229391' },
  { name: 'Chime', handle: '@HonestNeed', copy: '@HonestNeed' },
]

export default function DonationMethods() {
  const [copied, setCopied] = useState('')

  const copy = async (name: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(name)
      setTimeout(() => setCopied(''), 2200)
    } catch {
      // The handle is on screen, so it can still be selected by hand.
    }
  }

  return (
    <ul className={s.methods}>
      {METHODS.map((m) => {
        const label = (
          <>
            <strong>{m.name}</strong>
            <span>{m.handle}</span>
          </>
        )
        return (
          <li key={m.name}>
            {m.href ? (
              <a href={m.href} target="_blank" rel="noopener noreferrer">
                {label}
                <em>
                  Send <ArrowUpRight size={18} aria-hidden />
                </em>
              </a>
            ) : (
              <button type="button" onClick={() => copy(m.name, m.copy!)}>
                {label}
                <em aria-live="polite">
                  {copied === m.name ? 'Copied' : 'Copy'}{' '}
                  {copied === m.name ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
                </em>
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
