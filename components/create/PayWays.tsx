'use client'

import { Check, Plus } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { wayProblem, type PayWay, type Problems } from './setup'
import s from './create.module.css'

export const WAYS: [PayWay['type'], string][] = [
  ['venmo', 'Venmo'],
  ['paypal', 'PayPal'],
  ['cashapp', 'Cash App'],
  ['bank_transfer', 'Bank transfer'],
  ['crypto', 'Crypto'],
  ['other', 'Another way'],
]
const COINS: [string, string][] = [
  ['', 'Choose a coin'],
  ['btc', 'Bitcoin (BTC)'],
  ['eth', 'Ethereum (ETH)'],
  ['usdc', 'USD Coin (USDC)'],
  ['sol', 'Solana (SOL)'],
  ['matic', 'Polygon (MATIC)'],
]

/** Turn on the ways to be paid, then fill in each one. */
export default function PayWays({ ways, onChange, errors }: { ways: PayWay[]; onChange: (ways: PayWay[]) => void; errors: Problems }) {
  const set = (type: PayWay['type'], patch: Partial<PayWay>) => onChange(ways.map((w) => (w.type === type ? { ...w, ...patch } : w)))
  const toggle = (type: PayWay['type']) => onChange(ways.some((w) => w.type === type) ? ways.filter((w) => w.type !== type) : [...ways, { type }])

  return (
    <>
      <div className={a.chips} role="group" aria-label="Ways to be paid">
        {WAYS.map(([type, name]) => {
          const on = ways.some((w) => w.type === type)
          return (
            <button key={type} type="button" aria-pressed={on} onClick={() => toggle(type)}>
              {name} {on ? <Check size={18} strokeWidth={3} aria-hidden /> : <Plus size={18} aria-hidden />}
            </button>
          )
        })}
      </div>
      {errors.ways && (
        <p className={a.problem} role="alert">
          {errors.ways}
        </p>
      )}
      {ways.map((w) => {
        // Only complain about the part that is actually wrong.
        const wrong = errors[w.type]
        const inRouting = wrong && wrong === wayProblem(w) && wrong.includes('routing')
        return (
          <section key={w.type} className={s.way}>
            <h2>{WAYS.find(([t]) => t === w.type)?.[1]}</h2>
            {w.type === 'venmo' && (
              <Field label="Username" lead="@" autoCapitalize="none" autoComplete="off" spellCheck={false} value={w.username ?? ''} error={wrong} onChange={(e) => set('venmo', { username: e.target.value.replace(/^@/, '') })} />
            )}
            {w.type === 'cashapp' && (
              <Field label="Cashtag" lead="$" autoCapitalize="none" autoComplete="off" spellCheck={false} value={w.cashtag ?? ''} error={wrong} onChange={(e) => set('cashapp', { cashtag: e.target.value.replace(/^\$/, '') })} />
            )}
            {w.type === 'paypal' && <Field label="PayPal email" type="email" inputMode="email" autoComplete="email" value={w.email ?? ''} error={wrong} onChange={(e) => set('paypal', { email: e.target.value })} />}
            {w.type === 'bank_transfer' && (
              <>
                <Field label="Name on the account" autoComplete="name" value={w.accountHolder ?? ''} onChange={(e) => set('bank_transfer', { accountHolder: e.target.value })} />
                <div className={a.pair}>
                  <Field label="Routing number" inputMode="numeric" autoComplete="off" maxLength={9} value={w.routingNumber ?? ''} error={inRouting ? wrong : undefined} onChange={(e) => set('bank_transfer', { routingNumber: e.target.value.replace(/\D/g, '') })} />
                  <Field label="Account number" inputMode="numeric" autoComplete="off" maxLength={17} value={w.accountNumber ?? ''} error={inRouting ? undefined : wrong} onChange={(e) => set('bank_transfer', { accountNumber: e.target.value.replace(/\D/g, '') })} />
                </div>
                <p className={a.soft}>Anyone who starts a donation will see these numbers, because they need them to pay you.</p>
              </>
            )}
            {w.type === 'crypto' && (
              <>
                <SelectField label="Coin" value={w.cryptoType ?? ''} onChange={(cryptoType) => set('crypto', { cryptoType })} options={COINS} error={wrong && !w.cryptoType ? wrong : undefined} />
                <Field label="Wallet address" autoCapitalize="none" autoComplete="off" spellCheck={false} value={w.walletAddress ?? ''} error={w.cryptoType ? wrong : undefined} onChange={(e) => set('crypto', { walletAddress: e.target.value.trim() })} hint="Copy and paste it. A payment sent to a wrong address can’t be returned." />
              </>
            )}
            {w.type === 'other' && <TextField label="How should people pay you?" rows={3} maxLength={500} value={w.details ?? ''} error={wrong} onChange={(e) => set('other', { details: e.target.value })} />}
          </section>
        )
      })}
    </>
  )
}
