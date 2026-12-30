'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { BadgeCheck, BarChart3, BriefcaseBusiness, ChevronRight, Gift, Store } from 'lucide-react'
import { toast } from 'react-toastify'
import { useMyGiveaways, useMyOpportunities, useOwnBusinessProfile, useUpdateBusinessProfile } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Switch } from '@/components/account/Field'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural, whole } from '@/components/studio/data'
import v from '@/components/volunteer/volunteer.module.css'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import type { OwnBusinessProfile } from '@/types/business'
import { CHECKED, missing, shopHref } from './data'
import Giveaways from './Giveaways'
import Jobs from './Jobs'
import ProfileForm from './ProfileForm'
import Results from './Results'
import Shopfront from './Shopfront'
import Verify from './Verify'
import s from './business.module.css'

export type Tab = 'home' | 'edit' | 'jobs' | 'giveaways' | 'results' | 'verify'
const TABS = [
  ['home', 'Home', '/business/dashboard', Store],
  ['jobs', 'Jobs', '/business/dashboard?tab=jobs', BriefcaseBusiness],
  ['giveaways', 'Giveaways', '/business/dashboard?tab=giveaways', Gift],
  ['results', 'Results', '/business/impact', BarChart3],
  ['verify', 'Verify', '/business/dashboard?tab=verify', BadgeCheck],
] as const

/** The business owner's side: their shop, jobs, giveaways and results. */
export default function Desk({ tab }: { tab: Tab }) {
  return (
    <ProtectedRoute>
      <Inside tab={tab} />
    </ProtectedRoute>
  )
}

function Inside({ tab }: { tab: Tab }) {
  const { data: b, isLoading, error, refetch } = useOwnBusinessProfile()
  if (isLoading) return <PageLoader label="Opening your business" />
  if (error && !b && !missing(error)) return <Failed what="your business" retry={refetch} />
  const page = (children: ReactNode) => (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>{children}</div>
    </div>
  )
  if (!b)
    return page(
      <>
        <header style={{ paddingBottom: 48 }}>
          <h1>Open your shopfront</h1>
          <p className={a.lead}>Add your business to post volunteer jobs, run giveaways and show what you’ve given. Only the name is needed to start.</p>
        </header>
        <ProfileForm profile={null} />
      </>
    )
  return page(
    <>
      <nav className={a.tabs} aria-label="Your business">
        {TABS.map(([id, name, href, Icon]) => (
          <Link key={id} href={href} aria-current={tab === id || (id === 'home' && tab === 'edit') ? 'page' : undefined}>
            <Icon size={20} aria-hidden />
            {name}
          </Link>
        ))}
      </nav>
      <div className={s.desk}>
        {tab === 'home' && <Home b={b} />}
        {tab === 'edit' && (
          <div>
            <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)', marginBottom: 44 }}>Edit your shopfront</h1>
            <ProfileForm profile={b} />
          </div>
        )}
        {tab === 'jobs' && <Jobs />}
        {tab === 'giveaways' && <Giveaways />}
        {tab === 'results' && <Results b={b} />}
        {tab === 'verify' && <Verify b={b} />}
      </div>
    </>
  )
}

function Home({ b }: { b: OwnBusinessProfile }) {
  const update = useUpdateBusinessProfile()
  const [now] = useState(() => Date.now())
  const jobs = useMyOpportunities({ limit: 50 })
  const prizes = useMyGiveaways({ limit: 50 })
  const [state, tone] = CHECKED[b.verification_status] ?? CHECKED.unverified
  const open = (jobs.data?.opportunities ?? []).filter((o) => o.status === 'open')
  const running = (prizes.data?.giveaways ?? []).filter((g) => g.status === 'active')
  const due = running.filter((g) => new Date(g.ends_at).getTime() < now)
  const next = (
    [
      due.length > 0 && [`Pick winners for ${due.length === 1 ? `“${due[0].title}”` : plural(due.length, 'giveaway')}`, 'It has ended', due.length === 1 ? `/business/giveaways/${due[0].id}/winners` : '/business/dashboard?tab=giveaways'],
      !b.banner_url && ['Add a photo of your business', 'It fills the window of your shopfront', '/business/dashboard?tab=edit'],
      !b.logo_url && ['Add your logo', 'It goes on your sign', '/business/dashboard?tab=edit'],
      !b.description && ['Say what you do', 'A few sentences are enough', '/business/dashboard?tab=edit'],
      b.verification?.status === 'needs_more_info' && b.verification_status === 'pending' && ['Send us another paper', b.verification.review_notes || 'We need a little more to verify you', '/business/dashboard?tab=verify'],
      b.verification_status !== 'verified' && b.verification_status !== 'pending' && ['Get verified', 'Send us your papers, and people will see we’ve checked them', '/business/dashboard?tab=verify'],
      jobs.data && open.length === 0 && ['Post a volunteer job', 'Ask neighbors for a hand', '/business/dashboard?tab=jobs'],
      prizes.data && running.length === 0 && ['Give something away', 'Members enter for free, and you pick the winners', '/business/dashboard?tab=giveaways'],
    ] as (false | undefined | string[])[]
  ).filter((x): x is string[] => !!x)
  return (
    <>
      <header className={s.lead} style={{ padding: 0 }}>
        <div>
          <h1>{b.business_name}</h1>
          <p style={{ marginTop: 18 }}>
            <span className={v.state} data-tone={tone}>
              {state}
            </span>
          </p>
          <div className={a.buttons} style={{ marginTop: 28 }}>
            <Button as="link" href="/business/dashboard?tab=edit" size="xl">
              Edit
            </Button>
            <Button as="link" href={shopHref(b)} size="xl" variant="secondary">
              See it as others do
            </Button>
          </div>
        </div>
        <Shopfront shops={[{ name: b.business_name, logo: b.logo_url, photo: b.banner_url }]} />
      </header>
      {b.status === 'suspended' && (
        <div className={s.notice} data-tone="bad" role="alert">
          <h2 className={a.minor}>Your business page is switched off</h2>
          <p>{b.suspended_reason ? `Why: ${b.suspended_reason}` : 'Our team has switched it off, so nobody else can see it.'}</p>
          <p>
            <Link href="/support/new" style={{ color: 'inherit', fontWeight: 600 }}>
              {b.suspended_reason ? 'Talk to us about it' : 'Ask us why'}
            </Link>
          </p>
        </div>
      )}
      <dl className={a.facts} style={{ marginTop: 0 }}>
        {(
          [
            ['Open jobs', jobs.data && open.length],
            ['People who applied', jobs.data && jobs.data.opportunities.reduce((n, o) => n + (o.applications_count || 0), 0)],
            ['Open giveaways', prizes.data && running.length - due.length],
            ['Giveaway entries', prizes.data && prizes.data.giveaways.reduce((n, g) => n + (g.entries_count || 0), 0)],
          ] as [string, number | undefined][]
        ).map(([label, n]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{n === undefined ? '–' : whole(n)}</dd>
          </div>
        ))}
      </dl>
      {next.length > 0 && (
        <section>
          <h2>What to do next</h2>
          <ul className={a.rows}>
            {next.map(([title, why, href]) => (
              <li key={title}>
                <Link className={a.row} href={href}>
                  <span>
                    {title}
                    <small>{why}</small>
                  </span>
                  <ChevronRight size={22} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {b.status !== 'suspended' && (
        <Switch
          label="Show my business to everyone"
          hint="When this is off, your page and your place in the list are hidden."
          checked={b.status === 'active'}
          disabled={update.isPending}
          onChange={(on) =>
            update.mutate(
              { status: on ? 'active' : 'hidden' },
              {
                onSuccess: () => toast.success(on ? 'Everyone can see your business' : 'Your business is hidden'),
                onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')),
              }
            )
          }
        />
      )}
    </>
  )
}
