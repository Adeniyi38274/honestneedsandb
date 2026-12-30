'use client'

import Link from 'next/link'
import { useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { useSwipeFeed } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import type { SwipeCard } from '@/types/gamification'
import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './rewards.module.css'
import Shell, { Failed } from './Shell'

type Way = 'keep' | 'pass'
type Seen = Record<string, Way>
const KEY = 'hn_meet_people'

/** Choices last for this visit, so opening a campaign and coming back doesn't start over. */
let seen: Seen | null = null
const NONE: Seen = {}
const tellers = new Set<() => void>()
function read(): Seen {
  if (seen) return seen
  try {
    seen = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Seen
  } catch {
    seen = {}
  }
  return seen
}
function write(next: Seen) {
  seen = next
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Blocked storage only means the choices end with the page.
  }
  tellers.forEach((tell) => tell())
}
const watch = (tell: () => void) => {
  tellers.add(tell)
  return () => {
    tellers.delete(tell)
  }
}

function Photo({ card }: { card: SwipeCard }) {
  const src = normalizeImageUrl(card.image_url ?? undefined)
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" draggable={false} /> : <span>{card.title.charAt(0).toUpperCase()}</span>
}

function Card({ card, depth, onChoose }: { card: SwipeCard; depth: number; onChoose: (way: Way) => void }) {
  const x = useMotionValue(0)
  const rotateY = useTransform(x, [-260, 260], [-24, 24])
  const rotate = useTransform(x, [-260, 260], [-9, 9])
  const keep = useTransform(x, [30, 110], [0, 1])
  const pass = useTransform(x, [-110, -30], [1, 0])
  const top = depth === 0
  return (
    <motion.article
      className={s.card}
      data-top={top || undefined}
      aria-hidden={!top}
      style={{ x, rotateY, rotate, zIndex: 3 - depth }}
      initial={{ y: 60, z: -160, opacity: 0 }}
      animate={{ y: depth * 18, z: depth * -70, opacity: 1 }}
      exit="gone"
      variants={{ gone: (way: Way) => ({ x: way === 'keep' ? 460 : -460, rotateY: way === 'keep' ? 50 : -50, opacity: 0, transition: { duration: 0.32 } }) }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      drag={top ? 'x' : false}
      dragSnapToOrigin
      onDragEnd={(_e: unknown, info: PanInfo) => {
        const far = info.offset.x + info.velocity.x * 0.15
        if (Math.abs(far) > 120) onChoose(far > 0 ? 'keep' : 'pass')
      }}
    >
      <div>
        <Photo card={card} />
      </div>
      <motion.b className={s.verdict} data-side="keep" style={{ opacity: keep }} aria-hidden="true">
        Keep
      </motion.b>
      <motion.b className={s.verdict} data-side="pass" style={{ opacity: pass }} aria-hidden="true">
        Pass
      </motion.b>
      <div>
        <h2>{card.title}</h2>
        <p>{[card.city, card.miracle_mode && 'Needs help fast', card.shares > 0 && plural(card.shares, 'share')].filter(Boolean).join(', ')}</p>
        <p>{card.summary}</p>
      </div>
    </motion.article>
  )
}

/** Campaigns one at a time. The ones you keep are listed, so you can go back to them. */
export default function MeetPeople() {
  const { data, isLoading, isError, refetch } = useSwipeFeed({ limit: 20 })
  const choices = useSyncExternalStore(watch, read, () => NONE)
  const [way, setWay] = useState<Way>('pass')
  if (isError && !data) return <Failed what="campaigns" retry={refetch} />
  const cards = data ?? []
  const left = cards.filter((c) => !choices[c.id])
  const kept = cards.filter((c) => choices[c.id] === 'keep')
  const now = left[0]
  const choose = (next: Way) => {
    if (!now) return
    setWay(next)
    write({ ...choices, [now.id]: next })
  }
  const list = kept.length > 0 && (
    <>
      <h2>{plural(kept.length, 'person', 'people')} to come back to</h2>
      <ul className={s.kept}>
        {kept.map((c) => (
          <li key={c.id}>
            <Link href={`/campaigns/${c.id}`}>
              <span>
                <Photo card={c} />
              </span>
              <span>{c.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
  return (
    <Shell title="Meet people who need help" lead="Take them one at a time. Keep the ones you’d like to help, and they’ll be waiting for you below.">
      {isLoading ? (
        <PageLoader label="Finding people" />
      ) : cards.length === 0 ? (
        <p className={st.none}>No campaigns are open right now.</p>
      ) : (
        <div className={s.deckPage}>
          <div style={{ order: now ? undefined : -1 }}>
            {!now && <h2 style={{ marginBottom: 18 }}>That’s everyone for now</h2>}
            {list || (now ? <p className={a.lead}>Drag a card right to keep it or left to pass, or use the buttons.</p> : <p className={a.lead}>You didn’t keep anyone this time.</p>)}
            {!now && (
              <div className={a.buttons} style={{ marginTop: 26 }}>
                <Button size="lg" variant="secondary" onClick={() => write({})}>
                  Go through them again
                </Button>
              </div>
            )}
          </div>
          {now && (
            <div style={{ order: -1 }}>
              <div className={s.deck}>
                <AnimatePresence custom={way} initial={false}>
                  {left.slice(0, 3).map((c, i) => (
                    <Card key={c.id} card={c} depth={i} onChoose={choose} />
                  ))}
                </AnimatePresence>
              </div>
              <div className={s.choose} style={{ marginTop: 62 }}>
                <Button size="xl" variant="secondary" onClick={() => choose('pass')}>
                  Pass
                </Button>
                <Button size="xl" variant="gold" onClick={() => choose('keep')}>
                  Keep
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Shell>
  )
}
