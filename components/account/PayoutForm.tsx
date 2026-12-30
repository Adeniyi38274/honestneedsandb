'use client'

import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import type { PaymentMethod } from '@/types/paymentMethod'
import { Field, PasswordField, SelectField } from './Field'
import s from './account.module.css'

const MOBILE: [string, string][] = [
  ['', 'Choose one'],
  ['mpesa', 'M-Pesa'],
  ['mtn_money', 'MTN Mobile Money'],
  ['airtel_money', 'Airtel Money'],
]
const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max)

/** Bank details for new payouts. Mobile money can still be changed, but not added. */
export default function PayoutForm({ method, first, saving, onSave }: { method?: PaymentMethod; first: boolean; saving: boolean; onSave: (method: PaymentMethod, makePrimary: boolean) => void }) {
  const mobile = method?.type === 'mobile_money'
  const lastFour = method?.bank_account_last_four
  const [v, setV] = useState({
    holder: method?.bank_account_holder ?? '',
    bank: method?.bank_name ?? '',
    routing: '',
    account: '',
    kind: method?.bank_account_type ?? 'checking',
    phone: method?.mobile_number ?? '',
    provider: method?.mobile_provider ?? '',
  })
  const [primary, setPrimary] = useState(method?.isPrimary ?? first)
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({})
  const set = (key: keyof typeof v, value: string) => {
    setV({ ...v, [key]: value })
    setErrors({ ...errors, [key]: undefined })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found: typeof errors = mobile
      ? { phone: v.phone.replace(/\D/g, '').length < 7 ? 'Enter the full number, with country code' : undefined }
      : {
          holder: v.holder.trim() ? undefined : 'Enter the name on the account',
          routing: v.routing.length === 9 ? undefined : 'A routing number has 9 digits',
          account: v.account.length >= 4 ? undefined : 'Enter the full account number',
        }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    onSave(
      mobile
        ? { type: 'mobile_money', mobile_number: v.phone.replace(/[^\d+]/g, ''), mobile_provider: v.provider }
        : {
            type: 'bank_transfer',
            bank_account: { account_holder: v.holder.trim(), account_number: v.account, routing_number: v.routing, bank_name: v.bank.trim() || undefined, account_type: v.kind as 'checking' | 'savings' },
          },
      primary
    )
  }

  return (
    <form className={s.form} noValidate onSubmit={submit}>
      {mobile ? (
        <>
          <Field label="Mobile number" type="tel" autoComplete="tel" value={v.phone} error={errors.phone} onChange={(e) => set('phone', e.target.value)} />
          <SelectField label="Provider" value={v.provider} options={MOBILE} onChange={(x) => set('provider', x)} />
        </>
      ) : (
        <>
          {lastFour && <p className={s.soft}>We only keep the last four digits visible, so enter the numbers for the account ending {lastFour} again.</p>}
          <Field label="Name on the account" autoComplete="name" value={v.holder} error={errors.holder} onChange={(e) => set('holder', e.target.value)} />
          <div className={s.pair}>
            <Field label="Bank" autoComplete="off" value={v.bank} onChange={(e) => set('bank', e.target.value)} />
            <SelectField
              label="Account type"
              value={v.kind}
              onChange={(x) => set('kind', x)}
              options={[
                ['checking', 'Checking'],
                ['savings', 'Savings'],
              ]}
            />
          </div>
          <Field label="Routing number" inputMode="numeric" autoComplete="off" value={v.routing} error={errors.routing} hint="9 digits" onChange={(e) => set('routing', digits(e.target.value, 9))} />
          <PasswordField label="Account number" inputMode="numeric" autoComplete="off" value={v.account} error={errors.account} onChange={(e) => set('account', digits(e.target.value, 17))} />
        </>
      )}
      {!method?.isPrimary && !first && (
        <label className={s.tick}>
          <input type="checkbox" checked={primary} onChange={(e) => setPrimary(e.target.checked)} />
          Make this my main account
          <small>We’ll choose it for you when you ask for a payout.</small>
        </label>
      )}
      <Button type="submit" size="xl" fullWidth isLoading={saving}>
        {method ? 'Save changes' : 'Add account'}
      </Button>
      <p style={{ margin: 0, fontSize: 16, color: '#4d5a52' }}>Your numbers are encrypted, and shown only to the campaign creator who pays you.</p>
    </form>
  )
}
