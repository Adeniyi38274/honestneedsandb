'use client'

import { useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCreateGiveaway, useGiveawayLifecycle, useMyGiveaways, useUpdateGiveaway } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import r from '@/components/rewards/rewards.module.css'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { cents, plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import v from '@/components/volunteer/volunteer.module.css'
import { getApiErrorMessage } from '@/lib/api'
import type { BusinessGiveaway, GiveawayCreatePayload, GiveawayType } from '@/types/business'
import { PRIZE, RUN, localTime } from './data'
import { Picture } from './ProfileForm'

const ends = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const WHO: [NonNullable<GiveawayCreatePayload['entry_requirement']>, string][] = [
  ['none', 'Any member'],
  ['verified_user', 'Members whose ID we’ve checked'],
  ['donor', 'Members who’ve given to a campaign'],
]

/** Prizes this business is giving away. */
export default function Giveaways() {
  const { data, isLoading, isError, refetch } = useMyGiveaways({ limit: 50 })
  const { publish, cancel } = useGiveawayLifecycle()
  const [form, setForm] = useState<BusinessGiveaway | 'new' | null>(null)
  const [ask, setAsk] = useState<{ what: 'open' | 'cancel'; g: BusinessGiveaway } | null>(null)
  // One clock reading for the whole visit is close enough to tell open from ended.
  const [now] = useState(() => Date.now())
  if (form) return <GiveawayForm giveaway={form === 'new' ? null : form} onDone={() => setForm(null)} />
  const rows = data?.giveaways ?? []
  const act = () => {
    if (!ask) return
    ;(ask.what === 'open' ? publish : cancel).mutate(ask.g.id, {
      onSuccess: () => {
        toast.success(ask.what === 'open' ? 'Your giveaway is open' : 'The giveaway is cancelled')
        setAsk(null)
      },
      onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t save. Try again.')),
    })
  }
  return (
    <div>
      <div className={st.headRow}>
        <div>
          <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)' }}>Giveaways</h1>
          <p className={a.lead}>Members enter for free. When it ends, you pick the winners at random and send the prizes.</p>
        </div>
        {rows.length > 0 && (
          <Button size="xl" variant="gold" icon={<Plus size={20} />} onClick={() => setForm('new')}>
            New giveaway
          </Button>
        )}
      </div>
      {isLoading ? (
        <PageLoader label="Finding your giveaways" />
      ) : isError && !data ? (
        <Failed what="your giveaways" retry={refetch} />
      ) : rows.length === 0 ? (
        <div className={st.nothing}>
          <h2>You haven’t given anything away yet</h2>
          <p className={a.lead} style={{ marginTop: 0 }}>
            A free lunch or an hour of your time is enough. You can save a draft and open it later.
          </p>
          <Button size="xl" variant="gold" onClick={() => setForm('new')}>
            Set up a giveaway
          </Button>
        </div>
      ) : (
        <ul className={v.jobs}>
          {rows.map((g) => {
            const over = g.status === 'active' && new Date(g.ends_at).getTime() < now
            const [word, tone] = over ? ['Ready for you to pick winners', 'wait'] : (RUN[g.status] ?? RUN.draft)
            return (
              <li key={g.id} className={v.job}>
                <header>
                  <h2>{g.status === 'draft' ? g.title : <Link href={`/giveaways/${g.id}`}>{g.title}</Link>}</h2>
                  <span className={v.state} data-tone={tone}>
                    {word}
                  </span>
                </header>
                <dl>
                  {g.status !== 'draft' && (
                    <div>
                      <dt>Entries</dt>
                      <dd>{whole(g.entries_count)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Winners</dt>
                    <dd>{g.winners_count}</dd>
                  </div>
                  {g.estimated_value_cents > 0 && (
                    <div>
                      <dt>Worth</dt>
                      <dd>{cents(g.estimated_value_cents)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>{new Date(g.ends_at).getTime() < now ? 'Ended' : 'Ends'}</dt>
                    <dd>{ends(g.ends_at)}</dd>
                  </div>
                </dl>
                <div className={v.acts}>
                  {g.status === 'draft' && (
                    <>
                      {new Date(g.ends_at).getTime() > now && (
                        <Button size="lg" variant="gold" onClick={() => setAsk({ what: 'open', g })}>
                          Open it
                        </Button>
                      )}
                      <Button size="lg" variant="secondary" onClick={() => setForm(g)}>
                        Edit
                      </Button>
                    </>
                  )}
                  {['active', 'drawing_complete', 'fulfilled'].includes(g.status) && (
                    <Button as="link" size="lg" href={`/business/giveaways/${g.id}/winners`} variant={over || g.status === 'drawing_complete' ? 'primary' : 'secondary'}>
                      {over ? 'Pick winners' : g.status === 'active' ? 'See entries' : 'Winners and prizes'}
                    </Button>
                  )}
                  {g.status === 'active' && (
                    <Button size="lg" variant="ghost" onClick={() => setAsk({ what: 'cancel', g })}>
                      Cancel giveaway
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <Modal
        isOpen={!!ask}
        onClose={() => setAsk(null)}
        title={ask?.what === 'open' ? 'Open this giveaway?' : 'Cancel this giveaway?'}
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setAsk(null)}>
              {ask?.what === 'open' ? 'Not yet' : 'Keep it going'}
            </Button>
            <Button size="lg" variant={ask?.what === 'open' ? 'gold' : 'danger'} isLoading={publish.isPending || cancel.isPending} onClick={act}>
              {ask?.what === 'open' ? 'Open it' : 'Cancel the giveaway'}
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>
          {ask?.what === 'open'
            ? `Members can enter “${ask.g.title}” until ${ends(ask.g.ends_at)}. You’ll owe ${plural(ask.g.winners_count, 'prize')}, and you can’t change it once it’s open.`
            : `${ask?.g.entries_count ? `${plural(ask.g.entries_count, 'person has', 'people have')} entered “${ask.g.title}”, and we’ll tell them. ` : ''}Nobody will win, and you can’t open it again.`}
        </p>
      </Modal>
    </div>
  )
}

function GiveawayForm({ giveaway: g, onDone }: { giveaway: BusinessGiveaway | null; onDone: () => void }) {
  const form = useRef<HTMLFormElement>(null)
  const create = useCreateGiveaway()
  const update = useUpdateGiveaway()
  const [f, setF] = useState({
    title: g?.title ?? '',
    words: g?.description ?? '',
    kind: g?.giveaway_type ?? 'product',
    worth: g?.estimated_value_cents ? String(g.estimated_value_cents / 100) : '',
    winners: String(g?.winners_count ?? 1),
    who: g?.entry_requirement ?? 'none',
    ends: localTime(g?.ends_at),
    photo: g?.image_url ?? '',
    photoId: '',
  })
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const typed = (key: keyof typeof f) => ({ value: f[key], error: wrong[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    const winners = Number(f.winners)
    if (f.title.trim().length < 5) errors.title = 'Use 5 letters or more'
    if (!f.words.trim()) errors.words = 'Say what the prize is'
    if (f.worth && !(Number(f.worth) >= 0 && Number(f.worth) <= 1e6)) errors.worth = 'Enter dollars, up to 1,000,000'
    if (!Number.isInteger(winners) || winners < 1 || winners > 100) errors.winners = 'Enter 1 to 100'
    if (!f.ends) errors.ends = 'Choose when it ends'
    else if (new Date(f.ends).getTime() <= Date.now()) errors.ends = 'Choose a time that hasn’t passed'
    else if (new Date(f.ends).getTime() > Date.now() + 366 * 864e5) errors.ends = 'Choose a time within the next year'
    setWrong(errors)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const payload: GiveawayCreatePayload = {
      title: f.title.trim(),
      description: f.words.trim(),
      giveaway_type: f.kind as GiveawayType,
      estimated_value_cents: Math.round(Number(f.worth || 0) * 100),
      winners_count: winners,
      entry_requirement: f.who as GiveawayCreatePayload['entry_requirement'],
      ends_at: new Date(f.ends).toISOString(),
      image_url: f.photo,
      ...(f.photoId && { image_public_id: f.photoId }),
    }
    try {
      if (g) await update.mutateAsync({ id: g.id, payload })
      else await create.mutateAsync(payload)
      toast.success('Saved as a draft. Open it when you’re ready.')
      onDone()
      window.scrollTo({ top: 0 })
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'That didn’t save. Try again.'))
    }
  }
  const tickets = Math.max(1, Math.min(5, Number(f.winners) || 1))

  return (
    <div className={v.split}>
      <form ref={form} noValidate onSubmit={save}>
        <h1 style={{ fontSize: 'clamp(38px, 5vw, 64px)', marginBottom: 12 }}>{g ? 'Edit this draft' : 'New giveaway'}</h1>
        <Field label="What’s the prize?" maxLength={150} placeholder="Dinner for two" {...typed('title')} />
        <TextField label="Tell people about it" rows={4} maxLength={3000} {...typed('words')} />
        <SelectField label="Kind of prize" value={f.kind} onChange={(kind) => setF((x) => ({ ...x, kind: kind as GiveawayType }))} options={Object.entries(PRIZE)} />
        <Picture name="Photo of the prize" src={f.photo} onBusy={setBusy} onPicked={(photo, photoId) => setF((x) => ({ ...x, photo, photoId }))} />
        <div className={v.pair}>
          <Field label="Worth (optional)" type="number" inputMode="decimal" min={0} step="0.01" lead="$" {...typed('worth')} />
          <Field label="How many winners?" type="number" inputMode="numeric" min={1} max={100} {...typed('winners')} />
        </div>
        <SelectField label="Who can enter?" value={f.who} onChange={(who) => setF((x) => ({ ...x, who: who as typeof x.who }))} options={WHO} />
        <Field label="When does it end?" type="datetime-local" min={localTime(new Date().toISOString())} {...typed('ends')} />
        <div className={a.buttons}>
          <Button type="submit" size="xl" disabled={busy} isLoading={create.isPending || update.isPending}>
            Save draft
          </Button>
          <Button size="xl" variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        </div>
      </form>
      <aside aria-hidden="true" style={{ overflow: 'clip', overflowClipMargin: 40 }}>
        <ul className={r.tickets}>
          {Array.from({ length: tickets }, (_, i) => (
            <li key={i} style={{ '--i': i, '--mid': (tickets - 1) / 2, '--off': Math.abs(i - (tickets - 1) / 2) ** 2 * 2 } as React.CSSProperties}>
              <div>
                <strong>{f.title || 'Your prize'}</strong>
                <small>{f.ends ? `Ends ${ends(new Date(f.ends).toISOString())}` : 'One winner'}</small>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
