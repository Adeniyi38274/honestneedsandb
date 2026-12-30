'use client'

import { useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { LocateFixed, Map as MapIcon } from 'lucide-react'
import { toast } from 'react-toastify'
import { useFindStop, useTreasureHunt, useTreasureHunts } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import g from '@/components/give/give.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import StatePage, { PageLoader } from '@/components/StatePage'
import { day, plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { TreasureHuntView } from '@/types/gamification'
import s from './rewards.module.css'
import Shell, { Failed, SignIn } from './Shell'

export function Hunts() {
  const { data, isLoading, isError, refetch } = useTreasureHunts()
  if (isError) return <Failed what="the hunts" retry={refetch} />
  return (
    <Shell title="Treasure hunts" lead="Codes are hidden at places around a city. Find each one, enter it here and earn points.">
      {isLoading ? (
        <PageLoader label="Finding hunts" />
      ) : !data?.length ? (
        <p className={st.none}>There’s no hunt on right now.</p>
      ) : (
        <ul className={s.events}>
          {data.map((h) => (
            <li key={h._id} data-rise="">
              <Link href={`/rewards/treasure-hunts/${h.slug}`}>
                <div>
                  <p style={{ margin: '0 0 8px' }}>{[h.city, h.ends_at && `until ${day(h.ends_at)}`].filter(Boolean).join(', ')}</p>
                  <h2>{h.title}</h2>
                  {h.description && <p>{h.description}</p>}
                </div>
                <p>{plural(h.completion_reward_xp, 'extra point')} for finding them all</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}

/** Where a stop sits along the drawn trail. It's a picture of progress, not a map of real places. */
const spot = (i: number, n: number) => ({ x: n === 1 ? 50 : 12 + (i / (n - 1)) * 76, y: 50 + (i % 2 ? 24 : -20) + (i % 3) * 5 })

function Trail({ hunt }: { hunt: TreasureHuntView }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.5 })
  const spots = hunt.stops.map((stop, i) => ({ ...spot(i, hunt.stops.length), found: stop.found }))
  return (
    <div ref={box} className={s.trailBox} aria-hidden="true">
      <div className={s.trail}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points={spots.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#93b8a4" strokeWidth="3" strokeDasharray="7 6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {spots.map((p, i) => (
          <span key={i} data-found={p.found || undefined} style={{ '--x': `${p.x}%`, '--y': `${p.y}%` } as CSSProperties}>
            <i />
            {p.found && <b />}
          </span>
        ))}
      </div>
    </div>
  )
}

export function Hunt({ slug }: { slug: string }) {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data: h, isLoading, isError, error, refetch } = useTreasureHunt(slug)
  const find = useFindStop(slug)
  const [code, setCode] = useState('')
  const [looking, setLooking] = useState(false)
  if (isLoading) return <PageLoader label="Loading the hunt" />
  if (isError && (error as { response?: { status?: number } }).response?.status !== 404) return <Failed what="this hunt" retry={refetch} />
  if (!h)
    return (
      <StatePage sign={<MapIcon size={64} />} title="This hunt isn’t here" actions={<Button as="link" href="/rewards/treasure-hunts" size="lg">See all hunts</Button>}>
        It may be over, or the link may be wrong.
      </StatePage>
    )
  const here = () => {
    if (!navigator.geolocation) return toast.error('This device can’t share its location. Enter the code instead.')
    setLooking(true)
    navigator.geolocation.getCurrentPosition(
      (at) => {
        setLooking(false)
        find.mutate({ lat: at.coords.latitude, lng: at.coords.longitude })
      },
      (why) => {
        setLooking(false)
        toast.error(why.code === why.PERMISSION_DENIED ? 'Location is turned off for this site. Allow it in your browser, or enter the code.' : 'We couldn’t find where you are. Try again outdoors, or enter the code.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }
  return (
    <Shell
      title={h.title}
      lead={h.description || undefined}
      back={['/rewards/treasure-hunts', 'Treasure hunts']}
    >
      <div className={g.lead}>
        <div>
          <h2>{h.completed ? 'You found them all' : h.found_count ? `${whole(h.found_count)} of ${whole(h.total_stops)} found` : `${plural(h.total_stops, 'stop')} to find`}</h2>
          <p className={a.lead}>
            {h.city && `In ${h.city}. `}
            {!h.completed && `Find them all for ${plural(h.completion_reward_xp, 'extra point')}.`}
          </p>
          {!h.completed &&
            (signedIn ? (
              <form
                className={s.found}
                onSubmit={(e) => {
                  e.preventDefault()
                  if (code.trim()) find.mutate({ code: code.trim() }, { onSuccess: () => setCode('') })
                }}
              >
                <Field label="Code from the stop" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={64} hint="It’s printed under the square you scan." />
                <div className={a.buttons}>
                  <Button type="submit" size="lg" disabled={!code.trim()} isLoading={find.isPending && !looking}>
                    Enter code
                  </Button>
                  {h.stops.some((x) => x.has_gps && !x.found) && (
                    <Button type="button" size="lg" variant="secondary" icon={LocateFixed} isLoading={looking} disabled={find.isPending} onClick={here}>
                      I’m at a stop
                    </Button>
                  )}
                </div>
              </form>
            ) : (
              <SignIn>Log in to start finding stops.</SignIn>
            ))}
        </div>
        <Trail hunt={h} />
      </div>
      <section>
        <h2>The stops</h2>
        <ol className={s.stops}>
          {h.stops.map((x, i) => (
            <li key={i} data-found={x.found || undefined} data-rise="">
              <div>
                <strong>{x.name}</strong>
                <small>{x.hint}</small>
              </div>
              <em>{x.found ? 'Found' : plural(x.reward_xp, 'point')}</em>
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  )
}
