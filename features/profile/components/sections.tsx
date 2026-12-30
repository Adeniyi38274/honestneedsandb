'use client'

import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight, Award, HandHeart, HeartHandshake, Megaphone, Share2, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'
import { useProfileStrength } from '@/api/hooks/useProfile'
import s from '@/components/account/account.module.css'
import { Button } from '@/components/ui/Button'

import type { ProfileDashboard } from '@/types/profile'
import Staircase from './Staircase'

type Props = { data: ProfileDashboard }

const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 ? 2 : 0 })
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

/** What each unfinished part of a profile is called, and where it gets done. */
const TODO: Record<string, [label: string, href: string]> = {
  first_name: ['Add your first name', '/profile/setup'],
  last_name: ['Add your last name', '/profile/setup'],
  username: ['Choose a username', '/profile/setup'],
  bio: ['Write a short bio', '/profile/setup'],
  avatar: ['Add a photo', '/profile/setup?step=photo'],
  location: ['Add where you live', '/profile/setup?step=location'],
  email_verified: ['Verify your email', '/profile?tab=verification'],
  phone_verified: ['Verify your phone', '/profile?tab=verification'],
  identity_verified: ['Verify your identity', '/verify/identity'],
}

export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className={s.facts}>
      {items.map(([label, value]) => (
        <div key={label} data-rise="">
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Rows({ items }: { items: { label: string; note?: string; href: string; gain?: string }[] }) {
  return (
    <ul className={s.rows}>
      {items.map((x) => (
        <li key={x.label}>
          <Link className={s.row} href={x.href}>
            <span>
              {x.label}
              {x.note && <small>{x.note}</small>}
            </span>
            {x.gain && <em>{x.gain}</em>}
            <ArrowRight size={20} aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function OverviewSection({ data }: Props) {
  const strength = useProfileStrength()
  const list = data.completion.checklist
  const left = list.filter((x) => !x.done)
  const g = data.gamification
  // The strength check repeats much of the checklist, so show only what it adds.
  const listed = new Set(list.map((x) => x.key))
  const ideas = (strength.data?.suggestions ?? []).filter((x) => !listed.has(x.key))

  const todo = [
    ...left.map((x) => ({ label: TODO[x.key]?.[0] ?? x.key.replace(/_/g, ' '), href: TODO[x.key]?.[1] ?? '/profile/setup', gain: `+${x.weight}%` })),
    ...ideas.map((x) => ({ label: x.label, href: /story|area|why/.test(x.key) ? '/profile/setup?step=story' : '/profile/setup' })),
  ]

  return (
    <>
      <section className={s.climb}>
        <Staircase done={list.length - left.length} total={list.length || 1} />
        <div>
          <h2>{left.length ? `${plural(left.length, 'step')} left to finish your profile` : 'Your profile is complete'}</h2>
          <p className={s.lead}>
            {left.length ? `It’s ${data.completion.percent}% done. People look at who’s asking before they give.` : 'People can see who you are before they give or accept help.'}
          </p>
          {todo.length > 0 && <Rows items={todo} />}
        </div>
      </section>

      <section className={s.level} data-rise="">
        <h2>
          Level {g.current_level}: {g.current_title}
        </h2>
        <div className={s.bar} style={{ '--to': `${Math.max(2, Math.min(100, g.next_level ? g.percent_to_next : 100))}%` } as CSSProperties}>
          <i />
        </div>
        <p>
          {g.next_title && g.xp_remaining != null
            ? `${plural(g.xp_remaining, 'more point')} to reach ${g.next_title}. You earn points by giving, sharing and volunteering.`
            : `You’re at the top level, with ${plural(g.xp, 'point')}.`}
        </p>
      </section>
    </>
  )
}

export function GivingSection({ data }: Props) {
  const x = data.supporter_stats
  const gave = x.total_donated_cents > 0
  return (
    <section>
      <h2>{gave ? `You’ve given ${money(x.total_donated_cents)} to ${plural(x.campaigns_supported, 'campaign')}` : 'You haven’t given yet'}</h2>
      {!gave && (
        <>
          <p className={s.lead}>Money is one way. Sharing a campaign or offering an hour helps too.</p>
          <div className={s.buttons} style={{ marginTop: 24 }}>
            <Button as="link" href="/campaigns" size="lg">
              Find someone to help
            </Button>
          </div>
        </>
      )}
      <Facts
        items={[
          ['Hours volunteered', x.volunteer_hours.toLocaleString('en-US')],
          ['Campaigns shared', x.shares_completed.toLocaleString('en-US')],
          ['People referred', x.referrals.toLocaleString('en-US')],
          ['Impact score', x.community_impact_score.toLocaleString('en-US')],
        ]}
      />
      <div style={{ marginTop: 40 }}>
        <Rows
          items={[
            { label: 'Donations', note: 'Everything you’ve sent, with receipts', href: '/donations' },
            { label: 'Shares', note: 'Your links and what they’ve earned', href: '/shares' },
            { label: 'Prayers', note: 'Prayers you’ve offered', href: '/prayers' },
          ]}
        />
      </div>
    </section>
  )
}

export function CampaignsSection({ data }: Props) {
  const c = data.creator_stats
  if (!c.campaigns_created)
    return (
      <section>
        <h2>You haven’t started a campaign</h2>
        <p className={s.lead}>If you or someone near you needs help, tell people what’s needed and why.</p>
        <div className={s.buttons} style={{ marginTop: 24 }}>
          <Button as="link" href="/campaigns/new" variant="gold" size="lg">
            Start a campaign
          </Button>
        </div>
      </section>
    )

  const measures: [string, string, number][] = [
    ['Campaigns that reached their goal', `${c.success_rate}%`, c.success_rate],
    ['Messages you answer', `${c.response_rate}%`, c.response_rate],
    ...(c.rating_count > 0 ? ([[`Rating from ${plural(c.rating_count, 'person', 'people')}`, `${c.community_rating.toFixed(1)} of 5`, (c.community_rating / 5) * 100]] as [string, string, number][]) : []),
  ]
  return (
    <>
      <section>
        <h2>
          {c.funds_raised_cents > 0
            ? `Your campaigns have raised ${money(c.funds_raised_cents)} from ${plural(c.supporters_reached, 'supporter')}`
            : 'Your campaigns haven’t raised anything yet'}
        </h2>
        <Facts
          items={[
            ['Started', c.campaigns_created],
            ['Completed', c.campaigns_completed],
          ]}
        />
      </section>
      <section className={s.split}>
        <div>
          {measures.map(([label, value, pct]) => (
            <div key={label} className={s.measure} style={{ marginBottom: 28 }}>
              <p>
                {label} <strong>{value}</strong>
              </p>
              <div className={s.bar} style={{ '--to': `${Math.max(0, Math.min(100, pct))}%` } as CSSProperties}>
                <i />
              </div>
            </div>
          ))}
        </div>
        <div className={s.buttons} style={{ alignContent: 'start' }}>
          <Button as="link" href="/dashboard/campaigns" size="lg">
            See all my campaigns
          </Button>
          <Button as="link" href="/campaigns/new" variant="gold" size="lg">
            Start another
          </Button>
        </div>
      </section>
    </>
  )
}

const COIN: [RegExp, LucideIcon][] = [
  [/giv|donat/i, HeartHandshake],
  [/shar|referr/i, Share2],
  [/volunt|help/i, HandHeart],
  [/verif|trust/i, ShieldCheck],
  [/campaign|creat/i, Megaphone],
  [/commun/i, Sparkles],
]

export function RewardsSection({ data }: Props) {
  const { badges } = data.gamification
  const earned = data.supporter_stats.rewards_earned_cents
  return (
    <>
      <section>
        <h2>{earned > 0 ? `You’ve earned ${money(earned)} from sharing` : 'You haven’t earned from sharing yet'}</h2>
        <p className={s.lead}>{earned > 0 ? 'See what’s ready to pay out and what’s still being checked.' : 'Some campaigns pay a small reward when someone gives through your link.'}</p>
        <div className={s.buttons} style={{ marginTop: 24 }}>
          {earned > 0 ? (
            <Button as="link" href="/wallet" size="lg">
              Open wallet
            </Button>
          ) : (
            <Button as="link" href="/rewards" size="lg">
              See how rewards work
            </Button>
          )}
        </div>
      </section>
      <section>
        <h2>{badges.length ? plural(badges.length, 'badge') : 'No badges yet'}</h2>
        {badges.length === 0 && <p className={s.lead}>You’ll get your first one for giving, sharing, volunteering or verifying your account.</p>}
        <ul className={s.coins}>
          {badges.map((b, i) => {
            const Icon = COIN.find(([test]) => test.test(`${b.category} ${b.name}`))?.[1] ?? Award
            const when = new Date(b.earned_at)
            return (
              <li key={b.code}>
                <span className={s.coin} style={{ '--i': i } as CSSProperties} aria-hidden>
                  <b>
                    <Icon size={42} />
                  </b>
                  {[1, 3, 5, 7].map((z) => (
                    <i key={z} style={{ '--z': z } as CSSProperties} />
                  ))}
                  <b>
                    <Icon size={42} />
                  </b>
                </span>
                {b.name}
                {!isNaN(when.getTime()) && <small>{when.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</small>}
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
