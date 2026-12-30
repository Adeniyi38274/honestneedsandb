'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Gift } from 'lucide-react'
import { toast } from 'react-toastify'
import { useFulfilClaim, useGiveaway, useGiveawayClaims, useGiveawayLifecycle } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Shell, { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { cents, plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import v from '@/components/volunteer/volunteer.module.css'
import { getApiErrorMessage } from '@/lib/api'
import type { BusinessGiveaway, GiveawayClaim } from '@/types/business'
import { missing } from './data'
import s from './business.module.css'

const BACK: [string, string] = ['/business/dashboard?tab=giveaways', 'Your giveaways']
const long = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function Winners({ id }: { id: string }) {
  return (
    <ProtectedRoute>
      <Inside id={id} />
    </ProtectedRoute>
  )
}

function Inside({ id }: { id: string }) {
  const { data: g, isLoading, error, refetch } = useGiveaway(id)
  const drawn = !!g && g.status !== 'draft' && g.status !== 'active'
  const claims = useGiveawayClaims(id, drawn)
  const { draw } = useGiveawayLifecycle()
  const [sure, setSure] = useState(false)
  const [now] = useState(() => Date.now())
  if (isLoading) return <PageLoader label="Loading this giveaway" />
  if (error && !g && !missing(error)) return <Failed what="this giveaway" retry={refetch} />
  if (!g || g.is_owner === false)
    return (
      <StatePage sign={<Gift size={64} />} title="This giveaway isn’t yours" actions={<Button as="link" href={BACK[0]} size="lg">Your giveaways</Button>}>
        Only the business that set it up can pick winners and send prizes.
      </StatePage>
    )
  const early = new Date(g.ends_at).getTime() > now
  const pick = () =>
    draw.mutate(id, {
      onSuccess: () => {
        setSure(false)
        toast.success('Winners picked, and we’ve told them')
      },
      onError: (e) => toast.error(getApiErrorMessage(e, 'The draw didn’t run. Try again.')),
    })
  const list = claims.data?.claims ?? []
  const more = claims.data?.can_draw_again ?? 0
  return (
    <Shell
      title={drawn ? 'Send the prizes' : g.status === 'active' && !early ? 'Pick the winners' : 'Winners'}
      lead={
        <>
          <Link className={a.link} href={`/giveaways/${id}`}>
            {g.title}
          </Link>
          {g.estimated_value_cents > 0 && `, worth ${cents(g.estimated_value_cents)}`}
        </>
      }
      back={BACK}
    >
      {g.status === 'draft' ? (
        <p className={st.none}>
          This is still a draft.{' '}
          <Link className={a.link} href={BACK[0]}>
            Open it
          </Link>{' '}
          so people can enter.
        </p>
      ) : g.status === 'cancelled' ? (
        <p className={st.none}>You cancelled this giveaway, so there are no winners.</p>
      ) : g.status === 'active' ? (
        <div className={st.nothing} style={{ marginTop: 0 }}>
          <div style={{ marginLeft: 22 }}>
            <Parcel />
          </div>
          <h2>{g.entries_count === 0 ? (early ? 'Nobody has entered yet' : 'Nobody entered') : `${plural(g.entries_count, 'person has', 'people have')} entered`}</h2>
          <p className={a.lead} style={{ marginTop: 0 }}>
            {early
              ? `Entries are open until ${long(g.ends_at)}. You can pick ${plural(g.winners_count, 'winner')} after that.`
              : g.entries_count > 0
                ? `Entries have closed. We pick ${plural(g.winners_count, 'winner')} at random and tell them.`
                : 'Entries have closed, so there’s nobody to pick. You can cancel this giveaway and set up a new one.'}
          </p>
          {!early && g.entries_count > 0 && (
            <Button size="xl" variant="gold" onClick={() => setSure(true)}>
              Pick the winners
            </Button>
          )}
        </div>
      ) : claims.isLoading ? (
        <PageLoader label="Finding the winners" />
      ) : claims.isError && !claims.data ? (
        <Failed what="the winners" retry={claims.refetch} />
      ) : list.length === 0 ? (
        <p className={st.none}>No winners are recorded for this giveaway.</p>
      ) : (
        <>
          <ul className={s.parcels}>
            {list.map((c) => (
              <Prize key={c._id} claim={c} g={g} />
            ))}
          </ul>
          {more > 0 && (
            <div className={s.notice} data-tone="wait" style={{ marginTop: 44 }}>
              <h2 className={a.minor}>{more === 1 ? 'One prize wasn’t claimed' : `${more} prizes weren’t claimed`}</h2>
              <p>You can pick {more === 1 ? 'someone else' : 'other people'} who entered.</p>
              <Button size="lg" onClick={() => setSure(true)} style={{ marginTop: 16 }}>
                Pick {more === 1 ? 'someone else' : 'other people'}
              </Button>
            </div>
          )}
        </>
      )}
      <Modal
        isOpen={sure}
        onClose={() => setSure(false)}
        title={more ? 'Pick again?' : 'Pick the winners?'}
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setSure(false)}>
              Not yet
            </Button>
            <Button size="lg" variant="gold" isLoading={draw.isPending} onClick={pick}>
              Pick winners
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>
          We’ll choose at random, tell the {(more || g.winners_count) === 1 ? 'winner' : 'winners'}, and give them 30 days to claim. You can’t change who’s picked.
        </p>
      </Modal>
    </Shell>
  )
}

/** Open until the prize is on its way. */
const Parcel = ({ shut = false }: { shut?: boolean }) => (
  <div className={s.parcelBox} aria-hidden="true">
    <div className={s.parcel} data-shut={shut || undefined}>
      <i />
      <i />
      <i />
      <i />
      <i />
      <i />
      <b />
    </div>
  </div>
)

const STATE: Record<GiveawayClaim['status'], [string, string]> = {
  pending_claim: ['Waiting for them to claim it', ''],
  claimed: ['Ready for you to send', 'wait'],
  shipped: ['On its way', 'good'],
  redeemed: ['Used', 'good'],
  fulfilled: ['Done', 'good'],
  expired: ['Not claimed in time', 'bad'],
}

function Prize({ claim: c, g }: { claim: GiveawayClaim; g: BusinessGiveaway }) {
  const fulfil = useFulfilClaim()
  const [code, setCode] = useState(c.tracking_reference ?? '')
  const posted = g.giveaway_type === 'product'
  const name = c.winner_id && typeof c.winner_id === 'object' ? c.winner_id.display_name || c.winner_id.username || 'A winner' : 'A winner'
  const mark = (as: 'shipped' | 'redeemed' | 'fulfilled', said: string) =>
    fulfil.mutate({ claimId: c._id, mark: as, tracking_reference: code.trim() || undefined }, { onSuccess: () => toast.success(said), onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')) })
  const [word, tone] = STATE[c.status] ?? STATE.claimed
  const moving = c.status === 'shipped' || c.status === 'redeemed'
  const f = c.fulfilment
  const details = [
    ['Send it to', f?.shipping_address],
    ['Email', f?.contact_email],
    ['Phone', f?.contact_phone],
    ['Their note', f?.notes],
    [posted ? 'Tracking number' : 'Code', c.status === 'claimed' ? '' : c.tracking_reference],
  ].filter(([, x]) => x)
  return (
    <li>
      <Parcel shut={moving || c.status === 'fulfilled'} />
      <div>
        <header>
          <h2>{name}</h2>
          <span className={v.state} data-tone={tone}>
            {word}
          </span>
        </header>
        {c.status === 'pending_claim' && <p className={a.soft} style={{ marginTop: 10 }}>They have until {long(c.claim_deadline)} to tell you where to send it.</p>}
        {c.status !== 'pending_claim' && details.length > 0 && (
          <dl>
            {details.map(([label, x]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{x}</dd>
              </div>
            ))}
          </dl>
        )}
        {c.status === 'claimed' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              mark(posted ? 'shipped' : 'fulfilled', posted ? 'Marked as sent' : 'Marked as given')
            }}
          >
            <Field label={posted ? 'Tracking number (optional)' : 'Voucher or booking code (optional)'} hint="They can see this." value={code} onChange={(e) => setCode(e.target.value)} />
            <Button type="submit" size="lg" isLoading={fulfil.isPending} style={{ justifySelf: 'start' }}>
              {posted ? 'I’ve sent it' : 'I’ve given it to them'}
            </Button>
          </form>
        )}
        {moving && (
          <div className={v.acts} style={{ marginTop: 20 }}>
            <Button size="lg" isLoading={fulfil.isPending} onClick={() => mark('fulfilled', 'All done')}>
              {posted ? 'It arrived' : 'Mark as done'}
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}
