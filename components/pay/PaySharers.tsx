'use client'

import { useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowRight, Download, HandCoins, Search } from 'lucide-react'
import { useCreatorOwedPayouts } from '@/api/hooks/useCampaignPayouts'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { saveCsv } from '@/components/studio/Reports'
import { plural, usd, useMine } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import s from './pay.module.css'

/** Everyone who has asked for what they earned, one envelope per campaign. */
export default function PaySharers() {
  const owed = useCreatorOwedPayouts()
  const mine = useMine({ limit: 100 })
  const [find, setFind] = useState('')
  if (owed.isLoading || mine.isLoading) return <PageLoader label="Checking who’s waiting" />
  if (owed.isError)
    return (
      <StatePage sign={<HandCoins size={64} />} title="We couldn’t load your payments" actions={<Button size="lg" onClick={() => owed.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const items = owed.data?.items ?? []
  const groups = new Map<string, { title: string; amount: number; names: string[]; oldest: number }>()
  for (const it of items) {
    const g = groups.get(it.campaign_id) ?? { title: it.campaign_title, amount: 0, names: [], oldest: 0 }
    g.amount += it.amount
    g.names.push(it.sharer?.name || it.sharer?.username || 'Someone')
    g.oldest = Math.max(g.oldest, it.age_days)
    groups.set(it.campaign_id, g)
  }
  const word = find.trim().toLowerCase()
  const due = [...groups].filter(([, g]) => !word || `${g.title} ${g.names.join(' ')}`.toLowerCase().includes(word)).sort((x, y) => y[1].amount - x[1].amount)
  const settled = (mine.data?.campaigns ?? []).filter((c) => c.type === 'sharing' && !groups.has(c.id) && (!word || c.title.toLowerCase().includes(word)))

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={st.headRow} style={{ padding: '16px 0 36px' }}>
          <div>
            <p className={a.soft}>{items.length ? `You owe ${plural(items.length, 'person', 'people')}` : 'You owe'}</p>
            <h1>{usd(owed.data?.total_owed ?? 0)}</h1>
          </div>
          {items.length > 0 && (
            <Button
              size="lg"
              variant="secondary"
              icon={Download}
              onClick={() =>
                saveCsv(`people-to-pay-${new Date().toISOString().slice(0, 10)}.csv`, [
                  ['Name', 'Username', 'Campaign', 'Amount ($)', 'Days waiting', 'Paid by', 'Asked on'],
                  ...items.map((r) => [r.sharer?.name ?? '', r.sharer?.username ?? '', r.campaign_title, r.amount, r.age_days, String(r.payment_method?.type ?? '').replace(/_/g, ' '), r.requested_at.slice(0, 10)]),
                ])
              }
            >
              Save as a spreadsheet
            </Button>
          )}
        </header>
        {(items.length > 3 || word) && <Field label="Find a person or campaign" type="search" lead={<Search size={20} aria-hidden />} value={find} onChange={(e) => setFind(e.target.value)} />}

        {due.length > 0 ? (
          <ul className={s.envelopes}>
            {due.map(([id, g], i) => (
              <li key={id} data-rise="" style={{ '--i': i } as CSSProperties}>
                <Link href={`/sharers-payouts/${id}`}>
                  <span className={s.envelope} aria-hidden="true">
                    <i />
                    <b>{usd(g.amount)}</b>
                    <i />
                    <i />
                  </span>
                  <strong>{usd(g.amount)}</strong>
                  <span>{g.title}</span>
                  <small>
                    {g.names.length > 2 ? `${g.names[0]} and ${g.names.length - 1} others` : g.names.join(' and ')}
                    {g.oldest > 0 && `, waiting up to ${plural(g.oldest, 'day')}`}
                  </small>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={st.nothing}>
            <h2>{word ? 'No one by that name' : 'Everyone’s been paid'}</h2>
            <p>{word ? 'Try part of a name, or a campaign’s title.' : 'When someone asks for a reward they’ve earned, you’ll see it here.'}</p>
          </div>
        )}

        {settled.length > 0 && (
          <section style={{ marginTop: 84 }}>
            <h2>Nothing owed</h2>
            <ul className={a.rows}>
              {settled.map((c) => (
                <li key={c.id}>
                  <Link href={`/sharers-payouts/${c.id}`} className={a.row}>
                    <span>
                      {c.title}
                      <small>See past payments and requests</small>
                    </span>
                    <ArrowRight size={20} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
