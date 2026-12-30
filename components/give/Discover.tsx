'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { useCauseMatches, useRecommendedCampaigns, useVolunteerMatches } from '@/api/hooks/useAI'
import { useCampaign, useCampaigns } from '@/api/hooks/useCampaigns'
import type { Campaign } from '@/api/services/campaignService'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { CampaignPhoto } from '@/components/campaign/CampaignCard'
import { PageLoader } from '@/components/StatePage'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { RecommendationItem } from '@/types/ai'
import { campaignMeters, campaignPlace, needLabel } from '@/utils/campaignFigures'
import s from './give.module.css'

type View = 'you' | 'causes' | 'time'
const VIEWS: [View, string][] = [
  ['you', 'For you'],
  ['causes', 'Causes you care about'],
  ['time', 'Give time'],
]
const SKILLS = ['Driving', 'Moving and lifting', 'Cooking', 'Childcare', 'Repairs', 'Tutoring', 'Translation', 'Design']

function Door({ campaign: c, why, first, act }: { campaign: Campaign; why?: string; first?: boolean; act: string }) {
  const id = String(c.id || c._id)
  const meter = campaignMeters(c)[0]
  const where = [needLabel(c.need_type), campaignPlace(c)].filter(Boolean).join(', ')
  return (
    <li>
      <Link href={`/campaigns/${id}`} className={s.frame} tabIndex={-1} aria-hidden="true">
        <span>
          <CampaignPhoto campaign={c} eager={first} />
        </span>
      </Link>
      <div>
        {where && <p className={s.where}>{where}</p>}
        <h2>
          <Link href={`/campaigns/${id}`}>{c.title}</Link>
        </h2>
        {why && <p className={s.why}>{why}</p>}
        {meter && (
          <div className={s.meter}>
            <p>
              <strong>{meter.now}</strong> {meter.label} of {meter.goal}
            </p>
            <div className={a.bar} style={{ '--to': `${Math.max(2, meter.percent)}%` } as React.CSSProperties}>
              <i />
            </div>
          </div>
        )}
        <div className={s.act}>
          <Button as="link" href={`/campaigns/${id}`} size="lg">
            {act}
          </Button>
        </div>
      </div>
    </li>
  )
}

/** A match only carries a campaign's number, so its story is fetched here. Ones that have since closed are left out. */
function Match({ item, first, act, onGone }: { item: RecommendationItem; first?: boolean; act: string; onGone: (id: string) => void }) {
  const { data, isError } = useCampaign(item.ref_id)
  useEffect(() => {
    if (isError) onGone(item.ref_id)
  }, [isError, item.ref_id, onGone])
  if (isError) return null
  if (!data)
    return (
      <li aria-hidden="true">
        <span className={s.frame} />
        <div style={{ minHeight: 220 }} />
      </li>
    )
  return <Door campaign={data as unknown as Campaign} why={item.reason} first={first} act={act} />
}

const onlyCampaigns = (items?: RecommendationItem[]) => (items ?? []).filter((i) => i.ref_type === 'campaign')

/** Matches whose campaign can still be opened. */
function useOpenMatches(all?: RecommendationItem[]) {
  const [gone, setGone] = useState<string[]>([])
  const [onGone] = useState(() => (id: string) => setGone((now) => (now.includes(id) ? now : [...now, id])))
  return { items: onlyCampaigns(all).filter((i) => !gone.includes(i.ref_id)), onGone }
}

/** When there is nothing personal to go on, show who needs help now. */
function Newest({ note }: { note: string }) {
  const { data, isLoading, isError, refetch } = useCampaigns(1, 6, { status: 'active' })
  if (isLoading) return <PageLoader label="Finding campaigns" />
  const list = data?.campaigns ?? []
  return (
    <>
      <p className={a.lead}>{isError ? 'We couldn’t load any campaigns just now.' : list.length ? note : 'No campaigns are open right now. Check back soon.'}</p>
      {isError && (
        <Button size="lg" onClick={() => refetch()} style={{ marginTop: 20 }}>
          Try again
        </Button>
      )}
      <ul className={s.doors}>
        {list.map((c, i) => (
          <Door key={String(c.id || c._id)} campaign={c} first={i === 0} act="See how to help" />
        ))}
      </ul>
    </>
  )
}

function Matches({ query, note, act }: { query: ReturnType<typeof useRecommendedCampaigns>; note: string; act: string }) {
  const { items, onGone } = useOpenMatches(query.data?.items)
  if (query.isLoading) return <PageLoader label="Finding campaigns for you" />
  if (!items.length) return <Newest note={note} />
  return (
    <ul className={s.doors}>
      {items.map((item, i) => (
        <Match key={item.ref_id} item={item} first={i === 0} act={act} onGone={onGone} />
      ))}
    </ul>
  )
}

const ForYou = () => <Matches query={useRecommendedCampaigns(8)} note="Once you’ve given, shared or prayed, this page learns what you care about. Until then, here’s who needs help now." act="See how to help" />
const Causes = () => <Matches query={useCauseMatches(8)} note="Give to a cause and we’ll find others like it. Until then, here’s who needs help now." act="See how to help" />

function GiveTime() {
  const find = useVolunteerMatches()
  const [skills, setSkills] = useState<string[]>([])
  const [text, setText] = useState('')
  const typed = text.split(',').map((x) => x.trim()).filter(Boolean)
  const all = [...new Set([...skills, ...typed])]
  const { items, onGone } = useOpenMatches(find.data?.items)
  return (
    <>
      <form
        className={s.skills}
        onSubmit={(e) => {
          e.preventDefault()
          if (all.length) find.mutate({ skills: all, limit: 8 })
        }}
      >
        <h2>What could you help with?</h2>
        <div className={st.pills} role="group" aria-label="Common skills">
          {SKILLS.map((k) => (
            <button key={k} type="button" aria-pressed={skills.includes(k)} onClick={() => setSkills((now) => (now.includes(k) ? now.filter((x) => x !== k) : [...now, k]))}>
              {!skills.includes(k) && <Plus size={17} aria-hidden />} {k}
            </button>
          ))}
        </div>
        <Field label="Anything else" value={text} onChange={(e) => setText(e.target.value)} placeholder="Plumbing, sewing" hint="Separate each one with a comma." maxLength={200} />
        <div className={a.buttons}>
          <Button type="submit" size="lg" disabled={!all.length} isLoading={find.isPending}>
            Find people I can help
          </Button>
          <Button as="link" href="/volunteers" size="lg" variant="secondary">
            See all volunteering
          </Button>
        </div>
      </form>
      <div aria-live="polite">
        {find.isError && <p className={a.lead}>We couldn’t look for matches just now. Try again in a moment.</p>}
        {find.data && !items.length && <p className={a.lead}>Nobody needs exactly that right now. Try adding another skill.</p>}
      </div>
      {items.length > 0 && (
        <ul className={s.doors}>
          {items.map((item) => (
            <Match key={item.ref_id} item={item} act="Offer to help" onGone={onGone} />
          ))}
        </ul>
      )}
    </>
  )
}

/** The first page members see after logging in. */
export default function Discover() {
  const [view, setView] = useState<View>('you')
  const name = useAuthStore((state) => state.user?.displayName?.split(' ')[0])
  return (
    <div className={a.page}>
      <div className={a.wrap}>
        <header style={{ maxWidth: 860 }}>
          <h1>{name ? `${name}, here’s who you could help` : 'Here’s who you could help'}</h1>
          <div className={st.pills} role="group" aria-label="Show" style={{ marginTop: 28 }}>
            {VIEWS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>
                {label}
              </button>
            ))}
          </div>
        </header>
        {view === 'you' && <ForYou />}
        {view === 'causes' && <Causes />}
        {view === 'time' && <GiveTime />}
      </div>
    </div>
  )
}
