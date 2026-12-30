'use client'

import { useState } from 'react'
import { CloudOff, Gift } from 'lucide-react'
import { toast } from 'react-toastify'
import { useClaimPrize, useMyClaims } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import StatePage, { PageLoader } from '@/components/StatePage'
import { cents, plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { GiveawayClaim } from '@/types/business'
import s from './win.module.css'

const about = (c: GiveawayClaim) => {
  const gift = typeof c.giveaway_id === 'object' ? c.giveaway_id : null
  const from = typeof c.business_id === 'object' ? c.business_id : null
  return { title: gift?.title ?? 'Your prize', kind: gift?.giveaway_type, worth: gift?.estimated_value_cents ?? 0, from: from?.business_name ?? '' }
}
const full = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
const isLate = (c: GiveawayClaim) => c.status === 'expired' || (c.status === 'pending_claim' && new Date(c.claim_deadline).getTime() < Date.now())

function state(c: GiveawayClaim) {
  const by = about(c).from || 'The business'
  if (isLate(c)) return `This had to be claimed by ${full(c.claim_deadline)}`
  if (c.status === 'claimed') return `${by} has your details and will be in touch`
  if (c.status === 'shipped') return c.tracking_reference ? `On its way. Tracking number ${c.tracking_reference}` : 'On its way'
  const code = c.tracking_reference && about(c).kind !== 'product' ? `. Your code is ${c.tracking_reference}` : ''
  return (c.status === 'redeemed' ? 'Used' : 'You have it') + code
}

function Claim({ claim, onClose }: { claim: GiveawayClaim; onClose: () => void }) {
  const send = useClaimPrize()
  const email = useAuthStore((x) => x.user?.email)
  const { title, kind, from } = about(claim)
  const had = claim.fulfilment
  const [v, setV] = useState({ email: had?.contact_email || email || '', phone: had?.contact_phone ?? '', address: had?.shipping_address ?? '', notes: had?.notes ?? '' })
  const [tried, setTried] = useState(false)
  const wrong = {
    email: !v.email.trim() && !v.phone.trim() ? 'Give an email or a phone number, so they can reach you.' : v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim()) ? 'That email doesn’t look right.' : '',
    address: kind === 'product' && !v.address.trim() ? 'They need an address to send this to.' : '',
  }
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Claim ${title}`}
      footer={
        <Button type="submit" form="claim-gift" size="lg" variant="gold" isLoading={send.isPending}>
          Send my details
        </Button>
      }
    >
      <form
        id="claim-gift"
        className={s.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          setTried(true)
          if (wrong.email || wrong.address) return
          send.mutate(
            { claimId: claim._id, payload: { contact_email: v.email.trim(), contact_phone: v.phone.trim(), shipping_address: v.address.trim(), notes: v.notes.trim() } },
            {
              onSuccess: () => {
                toast.success('Claimed. The business will be in touch.')
                onClose()
              },
            }
          )
        }}
      >
        <p style={{ margin: 0 }}>{from || 'The business'} will use these only to get the prize to you.</p>
        <Field label="Email" type="email" autoComplete="email" value={v.email} error={tried ? wrong.email : undefined} onChange={(e) => setV({ ...v, email: e.target.value })} />
        <Field label="Phone (optional)" type="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        <TextField label={kind === 'product' ? 'Where should they send it?' : 'Address (only if they need to send something)'} rows={3} autoComplete="street-address" value={v.address} error={tried ? wrong.address : undefined} onChange={(e) => setV({ ...v, address: e.target.value })} />
        <TextField label="Anything they should know? (optional)" rows={2} maxLength={500} value={v.notes} hint="Such as your size, or days that suit you." onChange={(e) => setV({ ...v, notes: e.target.value })} />
      </form>
    </Modal>
  )
}

/** Prizes someone has won in business giveaways. */
export default function Wins() {
  const { data, isLoading, isError, refetch } = useMyClaims()
  const [claiming, setClaiming] = useState<GiveawayClaim | null>(null)
  if (isLoading) return <PageLoader label="Looking for your prizes" />
  if (isError)
    return (
      <StatePage sign={<CloudOff size={64} />} title="We couldn’t load your prizes" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const all = data?.claims ?? []
  if (!all.length)
    return (
      <StatePage sign={<Gift size={64} />} title="You haven’t won anything yet" actions={<Button as="link" href="/giveaways" size="xl" variant="gold">See what’s being given away</Button>}>
        When you do, you’ll claim it here.
      </StatePage>
    )
  const open = all.filter((c) => c.status === 'pending_claim' && !isLate(c))
  const rest = all.filter((c) => !open.includes(c))
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <h1 style={{ marginBottom: 44 }}>You’ve won {plural(all.length, 'prize')}</h1>
        <div className={st.stack}>
          {open.length > 0 && (
            <section className={st.waiting}>
              <h2>{open.length === 1 ? 'One to claim' : `${open.length} to claim`}</h2>
              <ul className={st.slips}>
                {open.map((c) => {
                  const x = about(c)
                  return (
                    <li key={c._id}>
                      <div>
                        <strong>{x.title}</strong>
                      </div>
                      <p>
                        {x.from && `From ${x.from}. `}
                        {x.worth > 0 && `Worth about ${cents(x.worth)}. `}
                        Claim it by {full(c.claim_deadline)}.
                      </p>
                      <div className={st.slipActions}>
                        <Button size="lg" onClick={() => setClaiming(c)}>
                          Claim it
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {rest.length > 0 && (
            <section>
              <h2>{rest.every(isLate) ? 'Too late to claim' : rest.some(isLate) ? 'Earlier prizes' : 'Claimed'}</h2>
              <ul className={a.rows}>
                {rest.map((c) => {
                  const x = about(c)
                  return (
                    <li key={c._id} className={a.row}>
                      <span>
                        {x.title}
                        <small>{state(c)}</small>
                      </span>
                      {x.worth > 0 && <em>{cents(x.worth)}</em>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
      {claiming && <Claim claim={claiming} onClose={() => setClaiming(null)} />}
    </div>
  )
}
