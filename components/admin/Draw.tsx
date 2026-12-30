'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useAllSweepstakes, useClaimsForSweepstakes, useSweepstakesActions } from '@/api/hooks/useSimpleSweepstakes'
import type { Sweepstakes } from '@/api/services/simpleSweepstakesService'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { cents, when, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { dateOf, stateOf, words, type Tone } from './data'
import { month as monthName } from './MoneyReports'
import { Ask, Load, None, Pairs, State, Top, type Question } from './parts'
import { useMay } from './nav'
import s from './admin.module.css'

const STATUS: Record<Sweepstakes['status'], [string, Tone]> = {
  active: ['Open', 'good'],
  drawing: ['Ready to draw', 'wait'],
  completed: ['Winner picked', 'good'],
  claimed: ['Prize paid', 'good'],
  cancelled: ['Cancelled', ''],
}
interface Claim {
  id: string
  winnerId?: string
  winnerName?: string
  winnerEmail?: string
  prizeAmount?: string
  status: string
  final?: boolean
  claimedAt?: string
  paidAt?: string
  residenceState?: string
  confirmedAdult?: boolean
  rejectionReason?: string
  paymentMethod?: string
  paymentDetails?: { accountName?: string; bankName?: string; accountNumber?: string; routingNumber?: string }
}
const thisMonth = () => `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`

export default function Draw() {
  const found = useAllSweepstakes()
  const { create, draw, cancel } = useSweepstakesActions()
  const [q, setQ] = useState<Question | null>(null)
  const act = useMay()('finance:act')
  const [claims, setClaims] = useState<Sweepstakes | null>(null)
  const [now] = useState(() => Date.now())

  return (
    <>
      <Top title="Monthly draw">Set up each month’s prize, pick a winner, check their claim, and mark it paid once you’ve sent the money.</Top>
      <div className={s.stack}>
        <section>
          <h2>Every draw</h2>
          <Load from={found} what="the draws">
            {({ data }) => {
              const list = [...(data ?? [])].sort((x, y) => y.month.localeCompare(x.month))
              return list.length ? (
                <ul className={s.list}>
                  {list.map((d) => {
                    const early = new Date(d.entryEndDate).getTime() > now
                    const ready = !d.winnerId && (d.status === 'active' || d.status === 'drawing')
                    return (
                      <li key={d.id} className={s.item}>
                        <div>
                          <h3>{monthName(d.month, true)}</h3>
                          <p className={s.meta}>
                            <span>{cents(d.prizeAmount)} prize</span>
                            <span>
                              {early ? 'Entries close' : 'Entries closed'} {dateOf(d.entryEndDate)}
                            </span>
                            {d.winnerId ? <Link href={`/admin/users/${d.winnerId}`}>See the winner</Link> : <span>Draw on {dateOf(d.drawingDate)}</span>}
                            {d.status === 'completed' && <span>Claim by {dateOf(d.claimDeadline)}</span>}
                            {!!d.winnerId && !!d.eligibleParticipants && <span>Picked from {whole(d.eligibleParticipants)}</span>}
                          </p>
                        </div>
                        <State as={STATUS[d.status] ?? stateOf(d.status)} />
                        {act && (ready || d.winnerId) && (
                          <div className={s.acts}>
                            {ready &&
                              (early ? (
                                <p style={{ margin: 0 }}>You can pick a winner once entries close.</p>
                              ) : (
                                <Button size="sm" variant="gold" onClick={() => setQ({ title: `Pick the ${monthName(d.month, true)} winner?`, text: `A member is picked at random and wins ${cents(d.prizeAmount)}. We tell them straight away. You can’t undo this.`, action: 'Pick a winner', done: 'We have a winner', run: () => draw(d.id) })}>
                                  Pick a winner
                                </Button>
                              ))}
                            {ready && (
                              <Button size="sm" variant="secondary" onClick={() => setQ({ title: `Cancel the ${monthName(d.month, true)} draw?`, text: 'Nobody wins it. You can set the month up again afterwards, with a different prize if you like.', action: 'Cancel the draw', danger: true, done: 'Draw cancelled', run: () => cancel(d.id) })}>
                                Cancel it
                              </Button>
                            )}
                            {d.canDrawAgain && (
                              <Button size="sm" variant="gold" onClick={() => setQ({ title: 'Pick someone else?', text: 'The first winner didn’t claim in time or can’t have the prize. Another member is picked at random. You can’t undo this.', action: 'Pick someone else', done: 'We have a new winner', run: () => draw(d.id) })}>
                                Pick someone else
                              </Button>
                            )}
                            {d.winnerId && (
                              <Button size="sm" onClick={() => setClaims(d)}>
                                See their claim
                              </Button>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <None>No draws yet. Set up the first one below.</None>
              )
            }}
          </Load>
        </section>
        {act && <NewDraw taken={(found.data?.data ?? []).filter((d) => d.status !== 'cancelled').map((d) => d.month)} ask={setQ} create={create} />}
      </div>
      {claims && <Claims of={claims} onClose={() => setClaims(null)} />}
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}

function NewDraw({ taken, ask, create }: { taken: string[]; ask: (q: Question) => void; create: (month: string, cents: number) => Promise<unknown> }) {
  const [month, setMonth] = useState('')
  const [prize, setPrize] = useState('')
  const [tried, setTried] = useState(false)
  const amount = Number(prize.replace(/,/g, ''))
  const errors = {
    month: !/^\d{4}-\d{2}$/.test(month) ? 'Choose a month' : month < thisMonth() ? 'Choose this month or a later one' : taken.includes(month) ? 'That month already has a draw' : '',
    prize: amount >= 1 && amount <= 1_000_000 ? '' : 'Enter an amount from $1 to $1,000,000',
  }
  const send = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (errors.month || errors.prize) return
    const total = Math.round(amount * 100)
    ask({
      title: `Set up the ${monthName(month, true)} draw?`,
      text: `The prize is ${cents(total)}. Members are entered automatically.`,
      action: 'Set it up',
      done: 'Draw set up',
      run: () => create(month, total).then(() => (setMonth(''), setPrize(''), setTried(false))),
    })
  }
  return (
    <section>
      <h2>Set up a draw</h2>
      <form className={s.form} style={{ maxWidth: 460, marginTop: 24 }} onSubmit={send} noValidate>
        <Field label="Month" type="month" min={thisMonth()} placeholder="2027-01" value={month} error={tried ? errors.month : ''} onChange={(e) => setMonth(e.target.value)} />
        <Field label="Prize" lead="$" inputMode="decimal" value={prize} error={tried ? errors.prize : ''} onChange={(e) => setPrize(e.target.value)} />
        <Button type="submit" size="lg" style={{ justifySelf: 'start' }}>
          Set it up
        </Button>
      </form>
    </section>
  )
}

function Claims({ of, onClose }: { of: Sweepstakes; onClose: () => void }) {
  const found = useClaimsForSweepstakes(of.id)
  const { approve, reject, paid } = useSweepstakesActions()
  const [q, setQ] = useState<Question | null>(null)
  if (q) return <Ask q={q} onClose={() => setQ(null)} />
  return (
    <Modal isOpen onClose={onClose} title={`${monthName(of.month, true)} claim`}>
      <Load from={found} what="the claim">
        {({ data }) => {
          const claims: Claim[] = Array.isArray(data) ? data : (data?.claims ?? [])
          return claims.length ? (
            <div className={s.form}>
              {claims.map((c) => (
                <div key={c.id}>
                  <State as={c.status === 'claimed' ? ['Paid', 'good'] : c.status === 'rejected' && !c.final ? ['Waiting for them to fix it', 'wait'] : undefined} of={c.status} />
                  <Pairs
                    rows={[
                      ['Winner', c.winnerName || c.winnerEmail],
                      ['Email', c.winnerEmail],
                      ['Prize', c.prizeAmount && `$${c.prizeAmount.replace(/^\$/, '')}`],
                      ['Claimed', when(c.claimedAt)],
                      ['Lives in', c.residenceState],
                      ['18 or older', c.confirmedAdult ? 'They confirmed it' : undefined],
                      ['Paid', when(c.paidAt)],
                      ['Pay by', words(c.paymentMethod)],
                      ['Name on the account', c.paymentDetails?.accountName],
                      ['Bank', c.paymentDetails?.bankName],
                      ['Account number', c.paymentDetails?.accountNumber],
                      ['Routing number', c.paymentDetails?.routingNumber],
                      ['Why it was turned down', c.rejectionReason],
                    ]}
                  />
                  {c.status === 'pending' && (
                    <div className={s.acts} style={{ marginTop: 22 }}>
                      <Button onClick={() => setQ({ title: 'Approve this claim?', text: 'Check their details first. You still need to send the money yourself.', action: 'Approve', done: 'Claim approved', run: () => approve(of.id, c.id) })}>Approve</Button>
                      <Button variant="secondary" onClick={() => setQ({ title: 'Ask them to fix it?', text: 'They see what you write and can send the claim again.', label: 'What needs fixing?', least: 5, action: 'Ask them', done: 'We’ve asked them to fix it', run: (w) => reject(of.id, c.id, w) })}>
                        Ask them to fix it
                      </Button>
                      <Button variant="danger" onClick={() => setQ({ title: 'Turn this claim down for good?', text: 'Use this if they can’t have the prize, for example because of their age or where they live. You can then pick someone else.', label: 'Why?', least: 5, action: 'Turn down', danger: true, done: 'Claim turned down', run: (w) => reject(of.id, c.id, w, true) })}>
                        Turn down
                      </Button>
                    </div>
                  )}
                  {c.status === 'approved' && (
                    <div className={s.acts} style={{ marginTop: 22 }}>
                      <Button variant="gold" onClick={() => setQ({ title: 'Have you sent the money?', text: 'We’ll tell the winner it’s on its way, and delete their full bank numbers.', action: 'Yes, it’s sent', done: 'Marked as paid', run: () => paid(of.id, c.id) })}>
                        Mark as paid
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0 }}>The winner hasn’t claimed the prize yet. They have until {dateOf(of.claimDeadline)}.</p>
          )
        }}
      </Load>
    </Modal>
  )
}
