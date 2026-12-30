'use client'

import { useRef, type CSSProperties } from 'react'
import { ExternalLink } from 'lucide-react'
import { hostOf, webUrl } from '@/components/business/data'
import Pic from '@/components/business/Pic'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { metalOf, nameOf, type Metal, type Sponsor } from './data'
import s from './sponsor.module.css'

export default function Plaque({ metal, name, note, logo, blank }: { metal: Metal; name: string; note?: string; logo?: string; blank?: boolean }) {
  return (
    <div className={s.plaque} data-metal={metal} data-blank={blank || undefined}>
      <i />
      <i />
      <i />
      <i />
      <div className={s.face}>
        <Pic src={logo} />
        <strong>{name}</strong>
        {note && <small>{note}</small>}
      </div>
    </div>
  )
}

/** Real sponsors on a curved wall. Spaces nobody has taken yet stay as outlines. */
export function Wall({ sponsors }: { sponsors: Sponsor[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.9, end: () => 0, calm: 0.5 })
  // Middle spaces fill first, so a short list still looks like a wall.
  const order = [
    [0, 0],
    [0, 1],
    [1, 0],
    [-1, 1],
    [-1, 0],
    [1, 1],
    [2, 0],
    [-2, 1],
    [-2, 0],
    [2, 1],
  ]
  return (
    <div ref={ref} className={s.wall} aria-hidden="true">
      <div className={s.curve}>
        {order.map(([c, row], i) => {
          const x = sponsors[i]
          return (
            <div key={`${c}${row}`} style={{ '--c': c, '--row': row } as CSSProperties}>
              {x ? <Plaque metal={metalOf(x.tierId)} name={nameOf(x)} logo={x.logoUrl} /> : <Plaque metal="paper" blank name={i === sponsors.length ? 'Your name here' : ''} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const BIG = ['platinum_national', 'gold_sponsor_org', 'silver_sponsor_org', 'growth_partner', 'champion']
const MID = ['platinum', 'gold']

/** The same sponsors as a list people can read and follow. */
export function SponsorList({ sponsors }: { sponsors: Sponsor[] }) {
  const groups: [string, Sponsor[], boolean][] = [
    ['Partners and champions', sponsors.filter((x) => BIG.includes(x.tierId)), true],
    ['Platinum and gold', sponsors.filter((x) => MID.includes(x.tierId)), true],
    ['Community sponsors', sponsors.filter((x) => !BIG.includes(x.tierId) && !MID.includes(x.tierId)), false],
  ]
  return (
    <>
      {groups
        .filter(([, list]) => list.length)
        .map(([title, list, big]) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul className={big ? `${s.sponsors} ${s.big}` : s.sponsors} style={{ marginTop: 26 }}>
              {list.map((x) => {
                const site = webUrl(x.websiteUrl)
                return (
                  <li key={x._id} data-metal={metalOf(x.tierId)} data-rise="">
                    <Pic src={x.logoUrl} />
                    <strong>{nameOf(x)}</strong>
                    {x.tagline && <p>{x.tagline}</p>}
                    {site && (
                      <a href={site} target="_blank" rel="noopener noreferrer">
                        {hostOf(site)} <ExternalLink size={17} aria-hidden />
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
    </>
  )
}
