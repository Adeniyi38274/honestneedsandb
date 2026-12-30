'use client'

import { rewardNow, type ShareConfig } from '@/utils/shareRewards'
import { useMemo, useState, type CSSProperties, type PointerEvent } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { useCampaigns } from '@/api/hooks/useCampaigns'
import CampaignsLoading from './CampaignsLoading'
import s from './landing.module.css'

type ApiPlace = string | { city?: string; state?: string; address?: string } | null | undefined

// The list endpoint has returned both current and older field names.
type ApiCampaign = {
  id?: string
  _id?: string
  title?: string
  description?: string
  location?: ApiPlace
  image_url?: string
  image?: { url?: string }
  creator_name?: string
  created_at?: string
  is_boosted?: boolean
  geographic_scope?: string
  campaign_type?: string
  share_config?: ShareConfig | null
  raised_amount?: number
  total_donation_amount?: number
  goal_amount?: number
  goals?: { goal_type?: string; target_amount?: number }[]
}

const FILTERS = ['All', 'Boosted', 'New today', 'With rewards', 'Near me'] as const
type Filter = (typeof FILTERS)[number]

const DAY = 24 * 60 * 60 * 1000
const dollars = (cents: number) => `$${Math.round(cents / 100).toLocaleString('en-US')}`

function place(loc: ApiPlace): string {
  if (!loc) return ''
  if (typeof loc === 'string') return loc
  return [loc.city, loc.state].filter(Boolean).join(', ') || loc.address || ''
}

function toCard(c: ApiCampaign) {
  const raised = c.raised_amount ?? c.total_donation_amount ?? 0
  const goal = c.goal_amount ?? c.goals?.find((g) => g.goal_type === 'fundraising')?.target_amount ?? 0
  const reward = c.campaign_type === 'sharing' ? rewardNow(c.share_config) : 0
  return {
    id: c.id || c._id || '',
    title: c.title || 'A neighbor’s need',
    text: c.description || '',
    meta: [c.creator_name, place(c.location)].filter(Boolean).join(', '),
    image: c.image_url || c.image?.url || '',
    boosted: !!c.is_boosted,
    created: c.created_at ? new Date(c.created_at).getTime() : 0,
    local: c.geographic_scope === 'local',
    reward: reward ? `Earn ${dollars(reward)}` : '',
    raised,
    goal,
    percent: goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0,
  }
}
type Card = ReturnType<typeof toCard>

const matches = (c: Card, f: Filter, now: number) =>
  f === 'All' ||
  (f === 'Boosted' && c.boosted) ||
  (f === 'New today' && now - c.created < DAY) ||
  (f === 'With rewards' && !!c.reward) ||
  (f === 'Near me' && c.local)

const Photo = ({ card }: { card: Card }) =>
  card.image ? (
    // Campaign photos come from creators' own hosts, so next/image can't be used here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={card.image} alt="" loading="lazy" />
  ) : (
    <span className={s.noPhoto} aria-hidden>
      {card.title.charAt(0).toUpperCase()}
    </span>
  )

const Progress = ({ card }: { card: Card }) =>
  card.goal > 0 ? (
    <div className={s.progress}>
      <div>
        <i style={{ width: `${card.percent}%` }} />
      </div>
      <p>
        <strong>{dollars(card.raised)}</strong> of {dollars(card.goal)}
      </p>
    </div>
  ) : null

function tilt(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return
  const box = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 9}deg`)
  e.currentTarget.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -9}deg`)
}
function settle(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--ry', '0deg')
  e.currentTarget.style.setProperty('--rx', '0deg')
}

export default function Campaigns() {
  const [filter, setFilter] = useState<Filter>('All')
  const [now] = useState(() => Date.now())
  const { data, isLoading, isError, refetch } = useCampaigns(1, 12, { status: 'active', sortBy: 'trending' })

  const cards = useMemo(() => ((data?.campaigns ?? []) as unknown as ApiCampaign[]).map(toCard), [data])
  // Feature a boosted campaign when there is one, otherwise the newest.
  const featured = useMemo(
    () => cards.find((c) => c.boosted) ?? [...cards].sort((a, b) => b.created - a.created)[0],
    [cards]
  )
  const shown = cards.filter((c) => c.id !== featured?.id && matches(c, filter, now)).slice(0, 6)

  if (isLoading) return <CampaignsLoading />
  if (isError || !featured) {
    return (
      <div className={s.notice}>
        <h3 className={s.h3}>{isError ? 'Campaigns didn’t load' : 'No campaigns yet'}</h3>
        <p>
          {isError
            ? 'The list is taking a moment to reach us. Try again, or open the full page.'
            : 'Be the first to post a need and rally your community.'}
        </p>
        <div className={s.btnRow}>
          {isError ? (
            <button type="button" className={`${s.btn} ${s.btnGreen}`} onClick={() => refetch()}>
              Try again
            </button>
          ) : (
            <Link href="/campaigns/new" className={`${s.btn} ${s.btnGreen}`}>
              Start a campaign
            </Link>
          )}
          <Link href="/campaigns" className={`${s.btn} ${s.btnLine}`}>
            View all campaigns
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <Link
        href={`/campaigns/${featured.id}`}
        className={s.featured}
        onPointerMove={tilt}
        onPointerLeave={settle}
        style={{ '--rx': '0deg', '--ry': '0deg' } as CSSProperties}
      >
        <div className={s.featuredPhoto}>
          <Photo card={featured} />
        </div>
        <div className={s.featuredText}>
          <p className={s.meta}>{['Featured campaign', featured.meta].filter(Boolean).join(' by ')}</p>
          <h3>{featured.title}</h3>
          {featured.text && <p className={s.clamp}>{featured.text}</p>}
          <Progress card={featured} />
          <span className={`${s.btn} ${s.btnGold}`}>View campaign</span>
        </div>
      </Link>

      {cards.length > 1 && (
        <div className={s.filters} role="group" aria-label="Filter campaigns">
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className={s.grid}>
          {shown.map((c) => (
            <Link key={c.id} href={`/campaigns/${c.id}`} className={s.card} onPointerMove={tilt} onPointerLeave={settle}>
              <div className={s.cardPhoto}>
                <Photo card={c} />
                {(c.boosted || c.reward) && <span className={s.tag}>{c.reward || 'Boosted'}</span>}
              </div>
              <h3>{c.title}</h3>
              {c.meta && <p className={s.meta}>{c.meta}</p>}
              <Progress card={c} />
            </Link>
          ))}
          {/* Phones show two in a row, so an odd one out gets a partner. */}
          {shown.length % 2 === 1 && (
            <Link href="/campaigns/new" className={`${s.card} ${s.cardNew}`}>
              <span aria-hidden>
                <Plus size={30} />
              </span>
              <h3>Your need could be here</h3>
              <p>Free to start</p>
            </Link>
          )}
        </div>
      ) : (
        cards.length > 1 && <p className={s.none}>No campaigns match “{filter}” right now. Try another filter.</p>
      )}

      <Link href="/campaigns" className={`${s.btn} ${s.btnLine}`}>
        View all campaigns
      </Link>
    </>
  )
}
