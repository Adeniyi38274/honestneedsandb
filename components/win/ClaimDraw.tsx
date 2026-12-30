'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, BadgeCheck, Ticket } from 'lucide-react'
import { useCheckWinner, useClaimPrize, useCurrentSweepstakes } from '@/api/hooks/useSimpleSweepstakes'
import a from '@/components/account/account.module.css'
import { Field, SelectField } from '@/components/account/Field'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { usd } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { DRAW_EXCLUDED, STATES } from '@/lib/usStates'
import s from './win.module.css'

const digits = (v: string) => v.replace(/\D/g, '')
/** Every US routing number carries a check digit, so a mistyped one can be caught here. */
const goodRouting = (v: string) => v.length === 9 && [3, 7, 1, 3, 7, 1, 3, 7, 1].reduce((n, w, i) => n + w * Number(v[i]), 0) % 10 === 0
const full = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

/** The winner of the monthly draw says where the money should go. */
export default function ClaimDraw({ id }: { id: string }) {
  const check = useCheckWinner(id)
  const { data: current } = useCurrentSweepstakes()
  const claim = useClaimPrize()
  const [v, setV] = useState({ name: '', bank: '', routing: '', account: '', state: '' })
  const [adult, setAdult] = useState(false)
  const [tried, setTried] = useState(false)

  if (check.isLoading) return <PageLoader label="Checking the draw" />
  // A failed check isn't a lost draw, so nobody is told they didn't win because of it.
  if (check.isError || !check.data?.data) return <Failed what="the result" retry={() => check.refetch()} />
  const r = check.data.data
  const back = (
    <Button as="link" href="/sweepstakes" size="lg">
      Back to the draw
    </Button>
  )
  // A claim just sent is waiting, whatever was said about the one before it.
  const ended = claim.isSuccess ? 'pending' : r.claimStatus
  if (claim.isSuccess || (r.winner && r.canClaim === false && r.claimStatus))
    return (
      <StatePage sign={<BadgeCheck size={64} />} title={ended === 'claimed' ? 'Your prize has been paid' : ended === 'rejected' ? 'We can’t pay this prize' : ended === 'approved' ? 'Your claim is approved' : 'We have your claim'} actions={back}>
        {ended === 'claimed' ? 'It was sent to the account you gave us. Banks can take a few days to show it.' : ended === 'rejected' ? `${r.rejectionReason ? `${r.rejectionReason} ` : ''}If you think that’s wrong, contact us.` : ended === 'approved' ? 'We’re sending the money to your bank account.' : 'We’ll check it, then send the money to your bank account. We’ll let you know when it’s on its way.'}
      </StatePage>
    )
  if (!r.winner || r.canClaim === false)
    return (
      <StatePage sign={<Ticket size={64} />} title={!r.drawn ? 'The winner hasn’t been drawn yet' : r.winner ? 'This prize can’t be claimed any more' : 'You didn’t win this one'} actions={back}>
        {r.winner ? 'The time to claim it has passed.' : r.drawn ? 'Active members are entered in the next draw automatically.' : 'Come back after the draw.'}
      </StatePage>
    )

  const draw = current?.data?.id === id ? current.data : undefined
  const amount = r.prizeAmount ?? draw?.prizeAmount
  const by = r.claimDeadline ?? draw?.claimDeadline
  const wrong = {
    adult: adult ? '' : 'You have to be 18 or older to claim.',
    state: !v.state ? 'Choose where you live.' : DRAW_EXCLUDED.includes(v.state) ? `We can’t pay prizes to people who live in ${v.state}.` : '',
    name: v.name.trim().length < 2 ? 'Enter the name on the account.' : '',
    bank: !v.bank.trim() ? 'Enter your bank’s name.' : '',
    routing: digits(v.routing).length !== 9 ? 'A routing number has nine digits.' : goodRouting(digits(v.routing)) ? '' : 'One of these digits is wrong. Check it against your bank’s site.',
    account: /^\d{4,17}$/.test(digits(v.account)) ? '' : 'Check this number. It’s usually 8 to 12 digits.',
  }
  const again = r.claimStatus === 'rejected'
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value })
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/sweepstakes" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> The draw
        </Link>
        <h1 style={{ margin: '18px 0 0' }}>You won{amount ? ` ${usd(amount / 100)}` : ''}</h1>
        <p className={a.lead} style={{ marginBottom: 44 }}>
          Tell us which bank account to send it to{by ? ` by ${full(by)}` : ''}. We’ll never ask you to pay anything to receive it.
        </p>
        {again && (
          <p className={s.fix} role="status">
            <strong>Something needs fixing before we can pay you</strong>
            {r.rejectionReason}
          </p>
        )}
        <div className={s.claim}>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              setTried(true)
              if (Object.values(wrong).some(Boolean)) return
              claim.mutate({ sweepstakesId: id, paymentDetails: { accountName: v.name.trim(), bankName: v.bank.trim(), routingNumber: digits(v.routing), accountNumber: digits(v.account), state: v.state, over18: adult } })
            }}
          >
            <SelectField label="Where you live" value={v.state} error={tried ? wrong.state : undefined} onChange={(state) => setV({ ...v, state })} options={[['', 'Choose'], ...STATES.map((x) => [x, x] as [string, string])]} />
            <Field label="Name on the account" autoComplete="name" value={v.name} maxLength={100} error={tried ? wrong.name : undefined} onChange={set('name')} />
            <Field label="Bank" value={v.bank} maxLength={100} error={tried ? wrong.bank : undefined} onChange={set('bank')} />
            <Field label="Routing number" inputMode="numeric" autoComplete="off" value={v.routing} maxLength={11} error={tried ? wrong.routing : undefined} hint="Nine digits, at the bottom left of a check." onChange={set('routing')} />
            <Field label="Account number" inputMode="numeric" autoComplete="off" value={v.account} maxLength={20} error={tried ? wrong.account : undefined} onChange={set('account')} />
            <label className={s.sure}>
              <input type="checkbox" checked={adult} aria-invalid={tried && !adult} onChange={(e) => setAdult(e.target.checked)} />
              <span>
                I’m 18 or older
                {tried && wrong.adult && <small role="alert">{wrong.adult}</small>}
              </span>
            </label>
            <div>
              <Button type="submit" size="xl" variant="gold" isLoading={claim.isPending}>
                {again ? 'Send it again' : 'Claim my prize'}
              </Button>
            </div>
          </form>
          <div className={s.check} aria-hidden="true">
            <div>
              <p>
                <small>Pay to</small>
                <strong>{amount ? usd(amount / 100) : ''}</strong>
              </p>
              <span>{v.name}</span>
              <span>{v.bank}</span>
              <small>{digits(v.account).length >= 4 ? `Account ending ${digits(v.account).slice(-4)}` : 'Honest Need'}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
