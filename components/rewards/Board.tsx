import type { CSSProperties } from 'react'
import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './rewards.module.css'

export interface Placed {
  id: string
  rank: number
  name: string
  value: string
  note?: string
  photo?: string | null
  me?: boolean
}

const BLOCKS = [
  { '--c': '#ffc233', '--lid': '#ffd977', '--on': '#15201a' },
  { '--c': '#0b5e3f', '--lid': '#2f8f63', '--on': '#fff' },
  { '--c': '#074029', '--lid': '#0d5a3b', '--on': '#fff' },
]

function Face({ name, photo }: { name: string; photo?: string | null }) {
  const src = photo && normalizeImageUrl(photo)
  return (
    <span className={s.face} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
    </span>
  )
}

/** The first three stand on blocks; everyone else is listed below them. */
export default function Board({ entries, only }: { entries: Placed[]; only?: boolean }) {
  const top = entries.length >= 3 ? entries.slice(0, 3) : []
  const rest = only ? [] : entries.slice(top.length)
  return (
    <>
      {top.length > 0 && (
        <ol className={s.podium}>
          {top.map((e, i) => (
            <li key={e.id}>
              <div className={s.who}>
                <Face name={e.name} photo={e.photo} />
                <strong>{e.me ? 'You' : e.name}</strong>
              </div>
              <div className={s.block} style={{ ...BLOCKS[i], '--place': i } as CSSProperties}>
                <b>{e.value}</b>
                <small>{['First', 'Second', 'Third'][e.rank - 1] ?? `Place ${e.rank}`}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
      {rest.length > 0 && (
        <ol className={s.places} start={rest[0].rank}>
          {rest.map((e) => (
            <li key={e.id} data-me={e.me || undefined}>
              <b>{e.rank}</b>
              <Face name={e.name} photo={e.photo} />
              <span>
                {e.me ? 'You' : e.name}
                {e.note && <small>{e.note}</small>}
              </span>
              <em>{e.value}</em>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
