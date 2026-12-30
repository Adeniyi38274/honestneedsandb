'use client'

import { useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { HandHeart, LifeBuoy, LocateFixed, TriangleAlert } from 'lucide-react'
import {
  useAcceptResponderRequest,
  useBrowseRequests,
  useCancelResponderRequest,
  useCreateResponderRequest,
  useEnrollResponder,
  useHopeResponderRealtime,
  useMyResponderRequests,
  useResolveResponderRequest,
  useSetResponderAvailability,
  useUpdateResponderStatus,
} from '@/api/hooks/useHopeResponder'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { person } from '@/components/community/people'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Modal } from '@/components/Modal'
import { Failed, SignIn } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural, when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { MessageButton } from '@/features/messaging'
import { useAuthStore } from '@/store/authStore'
import type { HopeResponderCategory, HopeResponderEnrollment, HopeResponderRequest, RequestStatus, ResponderEntryStatus, UrgencyLevel } from '@/types/volunteer'
import { useMyVolunteer } from './data'
import s from './volunteer.module.css'

type Spot = { latitude: number; longitude: number }
const KINDS: [HopeResponderCategory, string][] = [
  ['food', 'Food'],
  ['shelter', 'A place to stay'],
  ['medical', 'Medical help'],
  ['transport', 'A ride'],
  ['supplies', 'Supplies'],
  ['wellness_check', 'Checking on someone'],
  ['other', 'Something else'],
]
const URGENT: [UrgencyLevel, string][] = [
  ['critical', 'Right now'],
  ['high', 'Today'],
  ['medium', 'In the next few days'],
  ['low', 'When someone can'],
]
const STEP: Record<ResponderEntryStatus, string> = { accepted: 'Said yes', on_the_way: 'On the way', arrived: 'There now', completed: 'Finished', withdrawn: 'Pulled out' }
const STATE: Record<RequestStatus, [string, string]> = { open: ['Looking for help', 'wait'], matched: ['Help is coming', 'good'], resolved: ['Sorted', 'good'], expired: ['Ran out of time', ''], cancelled: ['Cancelled', ''] }
const MILES = [5, 10, 25, 50, 100]
/** The API measures in kilometers and allows up to 200. */
const km = (miles: number) => Math.min(200, Math.round(miles * 1.609))
const nameOf = <T extends string>(list: [T, string][], id: T) => list.find(([v]) => v === id)?.[1] ?? 'Something else'

/** Flat-earth offset in miles. Near enough at these distances. */
function offset(from: Spot, [lng, lat]: [number, number]) {
  const x = (lng - from.longitude) * 69.17 * Math.cos((from.latitude * Math.PI) / 180)
  const y = (lat - from.latitude) * 69.05
  return { x, y, miles: Math.hypot(x, y) }
}
const away = (miles: number) => (miles < 1 ? 'less than a mile away' : `about ${plural(Math.round(miles), 'mile')} away`)

export default function Need() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const [tab, setTab] = useState<'give' | 'ask'>('give')
  const [here, setHere] = useState<Spot | null>(null)
  const [miles, setMiles] = useState(25)
  const mine = useMyVolunteer()
  // The place someone signed up with stands in until they share where they are now.
  const base = mine.profile.data?.hope_responder?.location?.coordinates
  const spot = useMemo(() => here ?? (base?.length === 2 && (base[0] || base[1]) ? { latitude: base[1], longitude: base[0] } : null), [here, base])
  const [kind, setKind] = useState('')
  const calls = useBrowseRequests({ ...(spot ?? {}), radius_km: spot ? km(miles) : undefined, category: kind || undefined, limit: 30 }, signedIn && !mine.loading)
  useHopeResponderRealtime()

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">Hope Responders</h1>
            <p className={a.lead}>Volunteers who answer urgent calls near them: a meal, a ride, a safe place tonight.</p>
          </div>
          <Ground signedIn={signedIn} spot={spot} miles={miles} calls={calls.data?.requests ?? []} />
        </header>
        <p className={s.alert}>
          <TriangleAlert size={24} aria-hidden />
          <span>
            If anyone is in danger or needs an ambulance, call <a href="tel:911">911</a> first. Hope Responders are neighbors, not emergency services.
          </span>
        </p>
        <div className={s.switcher}>
          <button type="button" aria-pressed={tab === 'give'} onClick={() => setTab('give')}>
            <HandHeart aria-hidden /> I can help
          </button>
          <button type="button" aria-pressed={tab === 'ask'} onClick={() => setTab('ask')}>
            <LifeBuoy aria-hidden /> I need help
          </button>
        </div>
        {!signedIn ? (
          <SignIn>{tab === 'give' ? 'Log in to see who needs help near you.' : 'Log in to ask for help near you.'}</SignIn>
        ) : tab === 'give' ? (
          <Give {...{ mine, spot, setHere, miles, setMiles, kind, setKind, calls }} onOwn={() => setTab('ask')} />
        ) : (
          <Ask spot={spot} setHere={setHere} />
        )}
      </div>
    </div>
  )
}

/** You at the center, rings for distance, and a pin wherever someone is asking. */
function Ground({ signedIn, spot, miles, calls }: { signedIn: boolean; spot: Spot | null; miles: number; calls: HopeResponderRequest[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.85, end: () => 0, calm: 0.3 })
  const pins = !spot
    ? []
    : calls.flatMap((c) => {
        if (!c.location?.coordinates || !['open', 'matched'].includes(c.status)) return []
        const { x, y, miles: d } = offset(spot, c.location.coordinates)
        return d > miles * 1.05 ? [] : [{ id: c._id, x: x / miles, y: -y / miles, urgent: c.urgency === 'critical' }]
      })
  return (
    <figure style={{ margin: 0 }}>
      <div ref={ref} className={s.groundBox} aria-hidden="true">
        <div className={s.ground}>
          {[
            [1, '#e3efe7'],
            [0.74, '#c9e0d1'],
            [0.48, '#8fbfa2'],
            [0.24, '#0b5e3f'],
          ].map(([size, color]) => (
            <span key={size} className={s.ring} style={{ '--s': size, '--c': color } as CSSProperties} />
          ))}
          <span className={s.you} />
          {pins.map((p) => (
            <span key={p.id} className={s.flag} data-urgent={p.urgent || undefined} style={{ '--x': p.x, '--y': p.y } as CSSProperties}>
              <b />
            </span>
          ))}
        </div>
      </div>
      <figcaption style={{ textAlign: 'center' }}>{!signedIn ? 'Log in to see calls around you' : !spot ? 'Share where you are to see calls around you' : pins.length ? `${plural(pins.length, 'call')} for help within ${miles} miles` : `No calls within ${miles} miles`}</figcaption>
    </figure>
  )
}

/** Use the device's location, or type it in when that's blocked. */
function Locate({ spot, onSpot, what }: { spot: Spot | null; onSpot: (s: Spot) => void; what: string }) {
  const [state, setState] = useState<'' | 'busy' | 'blocked' | 'typed'>('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const find = () => {
    if (!navigator.geolocation) return setState('blocked')
    setState('busy')
    navigator.geolocation.getCurrentPosition(
      (at) => {
        onSpot({ latitude: at.coords.latitude, longitude: at.coords.longitude })
        setState('')
      },
      () => setState('blocked'),
      { timeout: 15000 }
    )
  }
  const bad = state === 'typed'
  return (
    <div className={s.locate}>
      <p>
        <strong>{what}</strong>
        <br />
        <span className={a.soft}>{spot ? `Location set: ${spot.latitude.toFixed(2)}, ${spot.longitude.toFixed(2)}` : 'We use it to work out who is close by.'}</span>
      </p>
      <Button size="lg" variant="secondary" icon={LocateFixed} isLoading={state === 'busy'} onClick={find} style={{ justifySelf: 'start' }}>
        {spot ? 'Use where I am now' : 'Use my location'}
      </Button>
      {state === 'blocked' && (
        <p className={a.problem} role="alert">
          We couldn’t get your location. Allow it in your browser’s settings, or type it below.
        </p>
      )}
      <details open={state === 'blocked' || undefined}>
        <summary>Type it instead</summary>
        <div style={{ display: 'grid', gap: 14, paddingTop: 12 }}>
          <p className={a.soft}>In a maps app, press and hold the place to see these two numbers.</p>
          <div className={s.pair}>
            <Field label="Latitude" inputMode="text" placeholder="33.75" value={lat} onChange={(e) => setLat(e.target.value)} />
            <Field label="Longitude" inputMode="text" placeholder="-84.39" value={lng} onChange={(e) => setLng(e.target.value)} />
          </div>
          {bad && (
            <p className={a.problem} role="alert">
              Those numbers don’t look right. Latitude is between -90 and 90, longitude between -180 and 180.
            </p>
          )}
          <Button
            size="lg"
            variant="secondary"
            style={{ justifySelf: 'start' }}
            onClick={() => {
              const y = Number(lat)
              const x = Number(lng)
              if (!lat.trim() || !lng.trim() || !(Math.abs(y) <= 90) || !(Math.abs(x) <= 180)) return setState('typed')
              onSpot({ latitude: y, longitude: x })
              setState('')
            }}
          >
            Use this place
          </Button>
        </div>
      </details>
    </div>
  )
}

function Kinds({ legend, value, onValue }: { legend: string; value: HopeResponderCategory[]; onValue: (v: HopeResponderCategory[]) => void }) {
  return (
    <fieldset className={s.kinds}>
      <legend>{legend}</legend>
      {KINDS.map(([id, name]) => (
        <label key={id}>
          <input type="checkbox" checked={value.includes(id)} onChange={() => onValue(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])} />
          {name}
        </label>
      ))}
    </fieldset>
  )
}

type GiveProps = {
  mine: ReturnType<typeof useMyVolunteer>
  spot: Spot | null
  setHere: (s: Spot) => void
  miles: number
  setMiles: (n: number) => void
  kind: string
  setKind: (k: string) => void
  calls: ReturnType<typeof useBrowseRequests>
  onOwn: () => void
}

function Give({ mine, spot, setHere, miles, setMiles, kind, setKind, calls, onOwn }: GiveProps) {
  if (mine.loading) return <PageLoader label="Checking your volunteer profile" />
  if (mine.failed && !mine.profile.data && !mine.jobs.data) return <Failed what="your volunteer profile" retry={mine.retry} />
  const role = mine.profile.data?.hope_responder
  const on = role?.enrolled && role.status === 'active'
  const rows = (calls.data?.requests ?? []).filter((c) => ['open', 'matched'].includes(c.status))
  return (
    <div className={st.stack}>
      {!mine.id ? (
        <section className={s.duty}>
          <h2>First, make a volunteer profile</h2>
          <p>People asking for help need to know who’s coming. It takes about a minute, and then you can sign up here.</p>
          <Button as="link" href="/volunteers/profile" size="lg" variant="gold" style={{ justifySelf: 'start' }}>
            Make my profile
          </Button>
        </section>
      ) : (
        <Duty key={`${role?.enrolled}-${role?.radius_km}`} role={role} spot={spot} setHere={setHere} />
      )}
      <section>
        <div className={st.headRow}>
          <h2>Who needs help</h2>
        </div>
        <div className={s.filters} style={{ marginTop: 22 }}>
          <SelectField label="What they need" value={kind} onChange={setKind} options={[['', 'Anything'], ...KINDS]} />
          <SelectField label="How far away" value={String(miles)} disabled={!spot} onChange={(v) => setMiles(Number(v))} options={MILES.map((n): [string, string] => [String(n), `${n} miles`])} />
        </div>
        {calls.isLoading ? (
          <PageLoader label="Looking for calls" />
        ) : calls.isError && !calls.data ? (
          <Failed what="calls for help" retry={calls.refetch} />
        ) : rows.length === 0 ? (
          <p className={st.none}>{kind || spot ? 'Nobody is asking for that nearby right now.' : 'Nobody is asking for help right now.'}</p>
        ) : (
          <ul className={s.jobs}>
            {rows.map((c) => (
              <Call key={c._id} call={c} spot={spot} own={!!c.own} ready={!!on} onOwn={onOwn} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Signing up as a responder, and going on and off call. */
function Duty({ role, spot, setHere }: { role?: Partial<HopeResponderEnrollment> | null; spot: Spot | null; setHere: (s: Spot) => void }) {
  const enroll = useEnrollResponder()
  const available = useSetResponderAvailability()
  const [open, setOpen] = useState(!role?.enrolled)
  const [kinds, setKinds] = useState<HopeResponderCategory[]>(role?.categories ?? [])
  const [reach, setReach] = useState(() => String(MILES.reduce((best, n) => (Math.abs(km(n) - (role?.radius_km || 40)) < Math.abs(km(best) - (role?.radius_km || 40)) ? n : best), 25)))
  const [error, setError] = useState('')
  const active = role?.status === 'active'
  const [title, words] = !role?.enrolled
    ? ['Sign up to answer calls', 'Tell us where you are and what you can help with. We’ll let you know when someone nearby asks.']
    : role.status === 'suspended'
      ? ['Your place is on hold', 'Contact support to find out why.']
      : active
        ? ['You’re on call', `We’ll tell you when someone nearby asks for help.${role.resolved_count ? ` You’ve helped ${plural(role.resolved_count, 'time')} so far.` : ''}`]
        : role.verified
          ? ['You’re off call', 'You won’t hear about new calls until you turn this back on.']
          : ['We’re checking your details', 'You can answer calls once our team approves you.']
  return (
    <section>
      <div className={s.duty}>
        <h2>{title}</h2>
        <p>{words}</p>
        {role?.enrolled && role.status !== 'suspended' && (
          <div className={a.buttons}>
            {role.verified && (
              <Button size="lg" variant="gold" isLoading={available.isPending} onClick={() => available.mutate(!active)}>
                {active ? 'Go off call' : 'Go on call'}
              </Button>
            )}
            <Button size="lg" variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
              Change my details
            </Button>
          </div>
        )}
        {role?.status === 'suspended' && (
          <Button as="link" href="/support" size="lg" variant="gold" style={{ justifySelf: 'start' }}>
            Contact support
          </Button>
        )}
      </div>
      {open && role?.status !== 'suspended' && (
        <form
          noValidate
          style={{ display: 'grid', gap: 30, maxWidth: 720, marginTop: 36 }}
          onSubmit={(e) => {
            e.preventDefault()
            if (!spot) return setError('Set your location first, so we know which calls are near you')
            setError('')
            enroll.mutate({ ...spot, radius_km: km(Number(reach)), categories: kinds }, { onSuccess: () => setOpen(false) })
          }}
        >
          <Locate spot={spot} onSpot={setHere} what="Where will you help from?" />
          <SelectField label="How far would you go?" value={reach} onChange={setReach} options={MILES.map((n): [string, string] => [String(n), `Up to ${n} miles`])} />
          <Kinds legend="What can you help with? Leave these empty for anything." value={kinds} onValue={setKinds} />
          {error && (
            <p className={a.problem} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="xl" variant="gold" isLoading={enroll.isPending} style={{ justifySelf: 'start' }}>
            {role?.enrolled ? 'Save my details' : 'Sign up'}
          </Button>
        </form>
      )}
    </section>
  )
}

function Call({ call: c, spot, own, ready, onOwn }: { call: HopeResponderRequest; spot: Spot | null; own: boolean; ready: boolean; onOwn: () => void }) {
  const accept = useAcceptResponderRequest()
  const update = useUpdateResponderStatus()
  const [did, setDid] = useState<ResponderEntryStatus | null>(null)
  const [out, setOut] = useState(false)
  // Whatever was just pressed shows at once; the next reload confirms it.
  const status = did ?? c.my_status ?? null
  const helping = !!status && status !== 'withdrawn'
  const asker = person(c.requester_id, 'Someone nearby')
  const going = c.coming_count ?? 0
  const next: Partial<Record<ResponderEntryStatus, [ResponderEntryStatus, string]>> = { accepted: ['on_the_way', 'I’m on my way'], on_the_way: ['arrived', 'I’m here'], arrived: ['completed', 'It’s done'] }
  const step = status && next[status]
  const move = (to: ResponderEntryStatus) => update.mutate({ requestId: c._id, status: to }, { onSuccess: () => { setDid(to); setOut(false) } })
  return (
    <li className={s.job} data-new={(c.urgency === 'critical' && !helping) || undefined}>
      <header>
        <h2>{c.title}</h2>
        <span className={s.state} data-tone={helping ? 'good' : c.urgency === 'critical' ? 'bad' : 'wait'}>
          {helping && status ? STEP[status] : nameOf(URGENT, c.urgency)}
        </span>
      </header>
      <p className={s.from}>{[nameOf(KINDS, c.category), c.city, spot && c.location?.coordinates && away(offset(spot, c.location.coordinates).miles), when(c.created_at)].filter(Boolean).join(', ')}</p>
      <p className={s.words}>{c.description}</p>
      <dl>
        <div>
          <dt>People coming</dt>
          <dd>
            {going} of {c.responders_needed}
          </dd>
        </div>
        {/* Where someone is, and how to call them, is only for people who said yes. */}
        {helping && c.address_text && (
          <div>
            <dt>Go to</dt>
            <dd>{c.address_text}</dd>
          </div>
        )}
        {helping && c.contact_phone && (
          <div>
            <dt>Call</dt>
            <dd>
              <a className={a.link} href={`tel:${c.contact_phone.replace(/[^\d+]/g, '')}`}>
                {c.contact_phone}
              </a>
            </dd>
          </div>
        )}
      </dl>
      <div className={s.acts}>
        {own ? (
          <Button size="lg" variant="secondary" onClick={onOwn}>
            This is yours. Manage it
          </Button>
        ) : helping ? (
          <>
            {step && (
              <Button size="lg" isLoading={update.isPending && update.variables?.status === step[0]} onClick={() => move(step[0])}>
                {step[1]}
              </Button>
            )}
            {asker.id && <MessageButton recipientId={asker.id} recipientName={asker.name} contextType="volunteer" subject={`Hope Responders: ${c.title}`} label="Message them" />}
            {status !== 'completed' && (
              <Button size="lg" variant="ghost" onClick={() => setOut(true)}>
                I can’t go now
              </Button>
            )}
          </>
        ) : ready ? (
          <Button size="lg" isLoading={accept.isPending} onClick={() => accept.mutate(c._id, { onSuccess: () => setDid('accepted') })}>
            I’ll help
          </Button>
        ) : (
          <p className={a.soft} style={{ color: 'inherit' }}>
            Sign up and go on call above to answer this.
          </p>
        )}
      </div>
      <Modal
        isOpen={out}
        onClose={() => setOut(false)}
        title="Pull out of this one?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setOut(false)}>
              Keep helping
            </Button>
            <Button size="lg" variant="danger" isLoading={update.isPending} onClick={() => move('withdrawn')}>
              Pull out
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>They’re counting on you, so do this only if you really can’t get there.</p>
      </Modal>
    </li>
  )
}

const BLANK = { title: '', words: '', category: 'food', urgency: 'high', city: '', address: '', phone: '', people: '1', hours: '24' }

function Ask({ spot, setHere }: { spot: Spot | null; setHere: (s: Spot) => void }) {
  const mine = useMyResponderRequests({ limit: 30 })
  const create = useCreateResponderRequest()
  const [f, setF] = useState(BLANK)
  const [error, setError] = useState('')
  const typed = (key: keyof typeof f) => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })
  const pick = (key: keyof typeof f) => (value: string) => setF((x) => ({ ...x, [key]: value }))
  const send = async (e: FormEvent) => {
    e.preventDefault()
    const wrong =
      (f.title.trim().length < 5 && 'Say what you need in a few words') ||
      (f.words.trim().length < 10 && 'Tell people a little more about what you need') ||
      (!(Number(f.people) >= 1 && Number(f.people) <= 50) && 'Ask for between 1 and 50 people') ||
      (!spot && 'Set the location first, so we can tell people nearby')
    if (wrong || !spot) return setError(wrong || '')
    setError('')
    try {
      await create.mutateAsync({
        ...spot,
        title: f.title.trim(),
        description: f.words.trim(),
        category: f.category as HopeResponderCategory,
        urgency: f.urgency as UrgencyLevel,
        city: f.city.trim() || undefined,
        address_text: f.address.trim() || undefined,
        contact_phone: f.phone.trim() || undefined,
        responders_needed: Math.round(Number(f.people)),
        expires_in_hours: Number(f.hours),
      })
      setF(BLANK)
      document.getElementById('asked')?.scrollIntoView({ behavior: 'smooth' })
    } catch {
      // The message is already on screen, and nothing they typed is lost.
    }
  }
  return (
    <div className={st.stack}>
      <section>
        <h2>Ask for help</h2>
        <form noValidate onSubmit={send} style={{ display: 'grid', gap: 24, maxWidth: 720, marginTop: 28 }}>
          <Field label="What do you need?" placeholder="A ride to the shelter tonight" maxLength={120} {...typed('title')} />
          <TextField label="Tell people a little more" rows={4} maxLength={1000} {...typed('words')} />
          <div className={s.pair}>
            <SelectField label="Kind of help" value={f.category} onChange={pick('category')} options={KINDS} />
            <SelectField label="How soon?" value={f.urgency} onChange={pick('urgency')} options={URGENT} />
          </div>
          <Locate spot={spot} onSpot={setHere} what="Where is help needed?" />
          <Field label="City" autoComplete="address-level2" {...typed('city')} />
          <Field label="Address or meeting place (optional)" hint="Shown to people who say they’ll come." {...typed('address')} />
          <Field label="Phone number (optional)" type="tel" autoComplete="tel" hint="Shown to people who say they’ll come." {...typed('phone')} />
          <div className={s.pair}>
            <Field label="People needed" type="number" inputMode="numeric" min={1} max={50} {...typed('people')} />
            <SelectField
              label="Keep asking for"
              value={f.hours}
              onChange={pick('hours')}
              options={[
                ['3', '3 hours'],
                ['12', '12 hours'],
                ['24', '1 day'],
                ['48', '2 days'],
                ['72', '3 days'],
              ]}
            />
          </div>
          {error && (
            <p className={a.problem} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="xl" variant="gold" isLoading={create.isPending} style={{ justifySelf: 'start' }}>
            Ask people nearby
          </Button>
        </form>
      </section>
      <section id="asked" style={{ scrollMarginTop: 120 }}>
        <h2>What you’ve asked for</h2>
        {mine.isLoading ? (
          <PageLoader label="Finding your requests" />
        ) : mine.isError && !mine.data ? (
          <Failed what="your requests" retry={mine.refetch} />
        ) : !mine.data?.requests.length ? (
          <p className={st.none}>You haven’t asked for anything yet.</p>
        ) : (
          <ul className={s.jobs}>
            {mine.data.requests.map((r) => (
              <Asked key={r._id} request={r} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function Asked({ request: r }: { request: HopeResponderRequest }) {
  const resolve = useResolveResponderRequest()
  const cancel = useCancelResponderRequest()
  const [stop, setStop] = useState(false)
  const people = r.responders.filter((x) => x.status !== 'withdrawn')
  const live = r.status === 'open' || r.status === 'matched'
  return (
    <li className={s.job}>
      <header>
        <h2>{r.title}</h2>
        <span className={s.state} data-tone={STATE[r.status][1]}>
          {STATE[r.status][0]}
        </span>
      </header>
      <p className={s.from}>
        {people.length} of {plural(r.responders_needed, 'person', 'people')} coming, asked {when(r.created_at)}
        {live && `, ${r.notified_count ? `${plural(r.notified_count, 'responder')} told` : 'nobody nearby is on call yet'}`}
      </p>
      {people.length > 0 && (
        <ul className={a.rows}>
          {people.map((x, i) => {
            const who = person(x.volunteer_id, 'A responder')
            return (
              <li key={who.id ?? i} className={a.row} style={{ flexWrap: 'wrap', background: '#fff' }}>
                <span>
                  {who.name}
                  <small>{STEP[x.status]}</small>
                </span>
                {who.id && <MessageButton recipientId={who.id} recipientName={who.name} contextType="volunteer" subject={`Hope Responders: ${r.title}`} label="Message" />}
              </li>
            )
          })}
        </ul>
      )}
      {live && (
        <div className={s.acts}>
          <Button size="lg" isLoading={resolve.isPending} onClick={() => resolve.mutate({ requestId: r._id })}>
            I got the help I needed
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setStop(true)}>
            Cancel request
          </Button>
        </div>
      )}
      <Modal
        isOpen={stop}
        onClose={() => setStop(false)}
        title="Cancel this request?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setStop(false)}>
              Keep it
            </Button>
            <Button size="lg" variant="danger" isLoading={cancel.isPending} onClick={() => cancel.mutate(r._id, { onSuccess: () => setStop(false) })}>
              Cancel request
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>{people.length ? `${plural(people.length, 'person has', 'people have')} said they’ll come. Message them first, so nobody sets out for nothing.` : 'People nearby will stop seeing it.'}</p>
      </Modal>
    </li>
  )
}
