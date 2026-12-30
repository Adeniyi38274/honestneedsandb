'use client'

import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowRight, BarChart3, HandCoins, Inbox, Megaphone, MessageCircle, Pencil, Plus, Rocket, Wallet } from 'lucide-react'
import a from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import Bars from './Bars'
import { cents, day, plural, usd, useMetrics, useMine, usePending, useRefunds, when } from './data'
import { Refunds, ToConfirm } from './Queues'
import Towers from './Towers'
import s from './studio.module.css'

const PLACES = [
  { href: '/dashboard/donations', label: 'Donations', Icon: HandCoins },
  { href: '/analytics', label: 'Reports', Icon: BarChart3 },
  { href: '/sharers-payouts', label: 'Pay sharers', Icon: Megaphone },
  { href: '/wallet', label: 'Wallet', Icon: Wallet },
  { href: '/boosts', label: 'Boosts', Icon: Rocket },
  { href: '/messages', label: 'Messages', Icon: MessageCircle },
]

export default function Dashboard() {
  const user = useAuthStore((st) => st.user)
  const mine = useMine()
  const metrics = useMetrics(30)
  const all = mine.data?.campaigns ?? []
  const running = all.filter((c) => c.status === 'active' || c.status === 'paused')
  const pending = usePending(running)
  const refunds = useRefunds(running)

  if (mine.isLoading) return <PageLoader label="Opening your dashboard" />
  if (mine.isError)
    return (
      <StatePage sign={<Inbox size={64} />} title="We couldn’t open your dashboard" actions={<Button size="lg" onClick={() => mine.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )

  const first = (user?.displayName ?? '').split(' ')[0]
  const raised = all.reduce((n, c) => n + c.raised, 0)
  const drafts = all.filter((c) => c.status === 'draft')
  const paused = all.filter((c) => c.status === 'paused')
  const bare = running.filter((c) => !c.photo)
  const standing = [...running].sort((x, y) => y.raised - x.raised).slice(0, 5)
  const todo = [
    ...drafts.map((c) => ({ href: '/dashboard/campaigns?status=draft', text: `Publish “${c.title}”`, note: 'Nobody can see it yet' })),
    ...paused.map((c) => ({ href: '/dashboard/campaigns?status=paused', text: `Start “${c.title}” again`, note: 'It’s paused, so it can’t take donations' })),
    ...bare.map((c) => ({ href: `/dashboard/campaigns/${c.id}/edit`, text: `Add a photo to “${c.title}”`, note: 'People trust a campaign they can see' })),
  ].slice(0, 5)
  const days = metrics.data?.days ?? []
  const gifts = (metrics.data?.gifts ?? []).slice(0, 5)

  if (all.length === 0)
    return (
      <StatePage
        sign={<Plus size={64} />}
        title={first ? `Welcome, ${first}` : 'Welcome'}
        actions={
          <Button as="link" href="/campaigns/new" size="xl" variant="gold">
            Start your first campaign
          </Button>
        }
      >
        Your campaigns, donations and results will show up here.
      </StatePage>
    )

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.top}>
          <div>
            <p className={a.soft}>{first ? `Hello, ${first}. You’ve raised` : 'You’ve raised'}</p>
            <h1>{cents(raised)}</h1>
            <p className={a.lead}>
              from {plural(all.reduce((n, c) => n + c.gifts, 0), 'gift')} across {plural(mine.data?.total ?? all.length, 'campaign')}
            </p>
            <div className={a.buttons}>
              <Button as="link" href="/campaigns/new" size="xl" variant="gold" icon={Plus}>
                Start a campaign
              </Button>
              <Button as="link" href="/dashboard/campaigns" size="xl" variant="secondary">
                Your campaigns
              </Button>
            </div>
          </div>
          {standing.length > 0 && <Towers campaigns={standing} />}
        </header>

        <div className={s.stack}>
          {(pending.rows.length > 0 || refunds.rows.length > 0) && (
            <section className={s.waiting}>
              {pending.rows.length > 0 && (
                <>
                  <h2>Did these arrive?</h2>
                  <p>Check your payment accounts, then say yes or no. A gift only counts once you’ve confirmed it.</p>
                  <ToConfirm rows={pending.rows.slice(0, 6)} />
                  {pending.rows.length > 6 && (
                    <Link className={a.link} href="/dashboard/donations">
                      See all {pending.rows.length}
                    </Link>
                  )}
                </>
              )}
              {refunds.rows.length > 0 && (
                <>
                  <h2>Refunds to answer</h2>
                  <Refunds rows={refunds.rows} />
                </>
              )}
            </section>
          )}

          {todo.length > 0 && (
            <section>
              <h2>Worth doing next</h2>
              <ul className={a.rows}>
                {todo.map((t) => (
                  <li key={t.text}>
                    <Link className={a.row} href={t.href}>
                      <Pencil size={22} aria-hidden />
                      <span>
                        {t.text}
                        <small>{t.note}</small>
                      </span>
                      <ArrowRight size={20} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <div className={s.headRow}>
              <h2>The last 30 days</h2>
              <Link className={a.link} href="/analytics">
                All reports
              </Link>
            </div>
            {metrics.isError ? (
              <p className={s.none}>We couldn’t load your numbers. Try again in a moment.</p>
            ) : (
              <>
                <Bars
                  name="Donations each day"
                  format={usd}
                  empty={metrics.isLoading ? 'Adding up your donations' : 'No donations in the last 30 days. Sharing your campaign is the best way to start them.'}
                  bars={days.map((d) => ({ label: day(d.date), full: new Date(d.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), value: d.amount }))}
                />
                <dl className={a.facts}>
                  <div>
                    <dt>Raised</dt>
                    <dd>{usd(metrics.data?.raised ?? 0)}</dd>
                  </div>
                  <div>
                    <dt>Gifts</dt>
                    <dd>{metrics.data?.donations ?? 0}</dd>
                  </div>
                  <div>
                    <dt>Shares</dt>
                    <dd>{metrics.data?.shares ?? 0}</dd>
                  </div>
                </dl>
              </>
            )}
          </section>

          {gifts.length > 0 && (
            <section>
              <h2>Latest gifts</h2>
              <ul className={a.rows}>
                {gifts.map((g) => (
                  <li key={g.id}>
                    <div className={a.row}>
                      <span>
                        {g.campaign ?? 'Your campaign'}
                        <small>{when(g.at)}</small>
                      </span>
                      {g.amount != null && <em>{usd(g.amount)}</em>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <nav aria-label="More for creators" className={s.places}>
            {PLACES.map(({ href, label, Icon }, i) => (
              <Link key={href} href={href} data-rise="" style={{ '--i': i } as CSSProperties}>
                <Icon aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </div>
  )
}
