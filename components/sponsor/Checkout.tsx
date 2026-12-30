'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, CreditCard, Medal } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import StatePage from '@/components/StatePage'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { calculateSponsorshipFees } from '@/lib/sponsorshipTiers'
import { useAuthStore } from '@/store/authStore'
import { TIERS, dollars, metalOf } from './data'
import Plaque from './Plaque'
import s from './sponsor.module.css'

/** Who is sponsoring, then Stripe takes the payment. The plaque is engraved as they type. */
export default function Checkout({ tierId }: { tierId: string }) {
  const tier = TIERS.find((t) => t.id === tierId)
  const user = useAuthStore((state) => state.user)
  const form = useRef<HTMLFormElement>(null)
  const [typed, setTyped] = useState<{ name?: string; business?: string; email?: string }>({})
  const [agreed, setAgreed] = useState(false)
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (!tier)
    return (
      <StatePage sign={<Medal size={64} />} title="We don’t have that level" actions={<Button as="link" href="/sponsorships" size="lg">See the levels</Button>}>
        It may have changed since you saved this link.
      </StatePage>
    )
  const name = typed.name ?? user?.displayName ?? ''
  const email = typed.email ?? user?.email ?? ''
  const business = typed.business ?? ''
  const needsBusiness = tier.price >= 1000
  const { platformFee, netAmount } = calculateSponsorshipFees(tier.price)

  const pay = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (!name.trim()) errors.name = 'Enter your name'
    if (needsBusiness && !business.trim()) errors.business = 'This level needs a business or group name'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter an email address, such as you@example.com'
    setWrong(errors)
    setError('')
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    if (!agreed) return setError('Tick the box to agree to the terms first')
    setBusy(true)
    try {
      const { data } = await apiClient.post<{ data?: { url?: string } }>('/sponsorships/create', { tierId: tier.id, sponsorName: name.trim(), businessName: business.trim(), email: email.trim() })
      if (!data.data?.url) throw new Error('no address')
      // Stays busy: the browser is on its way to Stripe.
      window.location.assign(data.data.url)
    } catch (err) {
      setError(getApiErrorMessage(err, 'We couldn’t open the payment page. You haven’t been charged. Try again.'))
      setBusy(false)
    }
  }

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/sponsorships#levels" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> All levels
        </Link>
        <h1 style={{ margin: '12px 0 44px', fontSize: 'clamp(40px, 6vw, 76px)' }}>Sponsor your neighbors</h1>
        <div className={s.checkout}>
          <form ref={form} noValidate onSubmit={pay}>
            <Field label="Your name" autoComplete="name" maxLength={100} hint="Shown on our sponsor wall, unless you add a business or group." value={name} error={wrong.name} onChange={(e) => setTyped((x) => ({ ...x, name: e.target.value }))} />
            <Field label={needsBusiness ? 'Business or group' : 'Business or group (optional)'} autoComplete="organization" maxLength={120} value={business} error={wrong.business} onChange={(e) => setTyped((x) => ({ ...x, business: e.target.value }))} />
            <Field label="Email" type="email" autoComplete="email" hint="So we can reach you about your sponsorship. It’s never shown." value={email} error={wrong.email} onChange={(e) => setTyped((x) => ({ ...x, email: e.target.value }))} />
            {tier.repayment && (
              <p className={s.terms}>
                This level lists a repayment total of {dollars(tier.repayment)}.{' '}
                <Link className={a.link} href="/contact">
                  Ask us about the terms
                </Link>{' '}
                before you pay.
              </p>
            )}
            <label className={st.agree} style={{ marginTop: 0 }}>
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>
                I agree to the{' '}
                <Link className={a.link} href="/terms" target="_blank">
                  terms
                </Link>{' '}
                and the sponsorship agreement
              </span>
            </label>
            {error && (
              <p className={a.problem} role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="xl" variant="gold" icon={<CreditCard size={20} />} isLoading={busy} style={{ justifySelf: 'start' }}>
              Pay {dollars(tier.price)}
            </Button>
            <p className={a.soft}>You’ll pay by card on Stripe’s secure page. It’s one payment, and it never repeats.</p>
          </form>
          <aside className={s.side}>
            <div className={s.stand} aria-hidden="true">
              <div>
                <Plaque metal={metalOf(tier.id)} name={business.trim() || name.trim() || 'Your name'} note={tier.name} />
              </div>
            </div>
            <div>
              <h2 className={a.minor} style={{ marginBottom: 14 }}>
                {tier.name}
              </h2>
              <ul className={s.perks}>
                {tier.benefits.map((b) => (
                  <li key={b}>
                    <Check size={20} aria-hidden />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <dl className={s.sum}>
              {tier.partnershipYears && (
                <div>
                  <dt>Lasts</dt>
                  <dd>{tier.partnershipYears === 1 ? '1 year' : `${tier.partnershipYears} years`}</dd>
                </div>
              )}
              <div>
                <dt>Goes to community programs</dt>
                <dd>{dollars(netAmount)}</dd>
              </div>
              <div>
                <dt>Runs Honest Need (20%)</dt>
                <dd>{dollars(platformFee)}</dd>
              </div>
              <div data-total="">
                <dt>You pay</dt>
                <dd>
                  {dollars(tier.price)}
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  )
}
