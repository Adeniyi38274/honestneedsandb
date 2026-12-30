'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Gift } from 'lucide-react'
import { toast } from 'react-toastify'
import { useEnterGiveaway, useGiveaway, useGiveawayBrowse } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import g from '@/components/give/give.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import Tilt from '@/components/motion/Tilt'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { cents, day, plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { BusinessGiveaway, GiveawayType } from '@/types/business'
import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './win.module.css'

const KINDS: [GiveawayType | '', string][] = [
  ['', 'Everything'],
  ['product', 'Products'],
  ['service', 'Services'],
  ['voucher', 'Vouchers'],
  ['experience', 'Experiences'],
]
const WHO = { none: '', donor: 'For people who have given', verified_user: 'For members whose ID we’ve checked' }

function timeLeft(at: string) {
  const hours = (new Date(at).getTime() - Date.now()) / 36e5
  if (hours <= 0) return 'Closed'
  if (hours < 24) return `${plural(Math.ceil(hours), 'hour')} left`
  return hours < 24 * 14 ? `${plural(Math.round(hours / 24), 'day')} left` : `Until ${day(at)}`
}
const isOpen = (x: BusinessGiveaway) => x.status === 'active' && new Date(x.ends_at).getTime() > Date.now()

function Picture({ of }: { of?: Pick<BusinessGiveaway, 'image_url' | 'title'> }) {
  const src = normalizeImageUrl(of?.image_url)
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" /> : <b>{of?.title.charAt(0).toUpperCase() ?? ''}</b>
}

/** A box that opens as the page scrolls, with the prize rising out of it. */
function PrizeBox({ of }: { of?: BusinessGiveaway }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.72, end: (h) => h * 0.15, calm: 0.75 })
  return (
    <div ref={box} className={s.boxScene} aria-hidden="true">
      <div className={s.box}>
        <i />
        <i />
        <i />
        <div className={s.prize}>
          <Picture of={of} />
        </div>
        <i />
        <div className={s.lid}>
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}

export function Giveaways() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const [kind, setKind] = useState<GiveawayType | ''>('')
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch, isPlaceholderData } = useGiveawayBrowse({ page, limit: 12, ...(kind && { type: kind }) })
  if (isError && !data) return <Failed what="the giveaways" retry={refetch} />
  const list = data?.giveaways ?? []
  const pages = Math.max(1, data?.pagination?.totalPages ?? 1)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={g.lead}>
          <div>
            <h1 data-words="">Gifts from local businesses</h1>
            <p className={a.lead}>Businesses give away things they make and do. Entering is free, and winners are drawn when it closes.</p>
            {signedIn && (
              <div className={a.buttons} style={{ marginTop: 28 }}>
                <Button as="link" href="/giveaways/wins" size="lg" variant="secondary">
                  See what I’ve won
                </Button>
              </div>
            )}
          </div>
          <PrizeBox of={list.find((x) => x.image_url) ?? list[0]} />
        </header>
        <div className={st.pills} role="group" aria-label="Show">
          {KINDS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              onClick={() => {
                setKind(key)
                setPage(1)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {isLoading ? (
          <PageLoader label="Finding giveaways" />
        ) : list.length === 0 ? (
          <p className={st.none}>{kind ? 'Nothing like that is being given away right now.' : 'Nothing is being given away right now. Check back soon.'}</p>
        ) : (
          <ul className={s.gifts} style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
            {list.map((x) => (
              <li key={x.id}>
                <Tilt max={7}>
                  <Link href={`/giveaways/${x.id}`} className={s.gift}>
                    <span>
                      <Picture of={x} />
                      <em>{isOpen(x) ? timeLeft(x.ends_at) : 'Closed'}</em>
                    </span>
                    <h2>{x.title}</h2>
                    <p>
                      {[x.business?.business_name && `From ${x.business.business_name}`, x.estimated_value_cents > 0 && `worth ${cents(x.estimated_value_cents)}`].filter(Boolean).join(', ')}
                      {WHO[x.entry_requirement] && (
                        <>
                          <br />
                          {WHO[x.entry_requirement]}
                        </>
                      )}
                    </p>
                  </Link>
                </Tilt>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
      </div>
    </div>
  )
}

function Enter({ gift: x }: { gift: BusinessGiveaway }) {
  const router = useRouter()
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const enter = useEnterGiveaway()
  const drawn = x.status === 'drawing_complete' || x.status === 'fulfilled'
  if (x.is_owner)
    return (
      <Button as="link" href={`/business/giveaways/${x.id}/winners`} size="xl">
        {drawn ? 'Manage winners' : 'Manage this giveaway'}
      </Button>
    )
  if (x.status === 'cancelled') return <p className={a.lead}>This giveaway was called off.</p>
  if (drawn)
    return (
      <>
        <p className={a.lead}>Winners have been drawn.</p>
        <Button as="link" href="/giveaways/wins" size="xl" style={{ marginTop: 18 }}>
          See if I won
        </Button>
      </>
    )
  if (x.has_entered || enter.isSuccess) return <p className={st.none} style={{ marginTop: 0 }}>You’re entered. Winners are drawn after {day(x.ends_at)}, and we’ll tell you if you’re one of them.</p>
  if (!isOpen(x)) return <p className={a.lead}>Entries have closed. The winners will be drawn soon.</p>
  if (signedIn && x.entry_block)
    return (
      <>
        <p className={a.lead}>{x.entry_block === 'verify' ? 'Only members whose ID we’ve checked can enter this one.' : 'Only people who have given to a campaign can enter this one.'}</p>
        <Button as="link" href={x.entry_block === 'verify' ? '/verify/identity' : '/campaigns'} size="xl" style={{ marginTop: 18 }}>
          {x.entry_block === 'verify' ? 'Get my ID checked' : 'Find a campaign to help'}
        </Button>
      </>
    )
  return (
    <>
      <Button
        size="xl"
        variant="gold"
        isLoading={enter.isPending}
        onClick={() => (signedIn ? enter.mutate(x.id, { onSuccess: () => toast.success('You’re entered') }) : router.push(`/login?redirect=/giveaways/${x.id}`))}
      >
        {signedIn ? 'Enter for free' : 'Log in to enter'}
      </Button>
      {WHO[x.entry_requirement] && <p className={a.lead}>{x.entry_requirement === 'donor' ? 'Only people who have given to a campaign can enter.' : 'Only members whose ID we’ve checked can enter.'}</p>}
    </>
  )
}

export function Giveaway({ id }: { id: string }) {
  const { data: x, isLoading, isError, error, refetch } = useGiveaway(id)
  if (isLoading) return <PageLoader label="Loading the giveaway" />
  if (isError && (error as { response?: { status?: number } }).response?.status !== 404) return <Failed what="this giveaway" retry={refetch} />
  if (!x)
    return (
      <StatePage sign={<Gift size={64} />} title="This giveaway isn’t here" actions={<Button as="link" href="/giveaways" size="lg">See all giveaways</Button>}>
        It may be over, or the link may be wrong.
      </StatePage>
    )
  const from = x.business
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/giveaways" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> Giveaways
        </Link>
        <header className={g.lead}>
          <div>
            <h1 data-words="">{x.title}</h1>
            {from?.business_name && (
              <p className={a.lead}>
                From{' '}
                <Link className={a.link} href={`/business/${from.slug || from._id}`}>
                  {from.business_name}
                </Link>
                {from.is_verified && ', a verified business'}
              </p>
            )}
            <div style={{ marginTop: 30 }}>
              <Enter gift={x} />
            </div>
          </div>
          <PrizeBox of={x} />
        </header>
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 }}>
            {x.estimated_value_cents > 0 && (
              <div>
                <dt>Worth about</dt>
                <dd>{cents(x.estimated_value_cents)}</dd>
              </div>
            )}
            <div>
              <dt>{x.winners_count === 1 ? 'Winner' : 'Winners'}</dt>
              <dd>{whole(x.winners_count)}</dd>
            </div>
            <div>
              <dt>{x.entries_count === 1 ? 'Entry so far' : 'Entries so far'}</dt>
              <dd>{whole(x.entries_count)}</dd>
            </div>
            <div>
              <dt>{isOpen(x) ? 'Closes' : 'Closed'}</dt>
              <dd>{day(x.ends_at)}</dd>
            </div>
          </dl>
          {x.description && (
            <section>
              <h2>What you could win</h2>
              <p className={s.words} style={{ marginTop: 18 }}>
                {x.description}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
