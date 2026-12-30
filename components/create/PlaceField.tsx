'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { MapPin } from 'lucide-react'
import { Field } from '@/components/account/Field'
import s from './create.module.css'

interface Found {
  place_id: number
  display_name: string
  address: Record<string, string | undefined>
}

const nameOf = ({ address: a, display_name }: Found) =>
  [a.city || a.town || a.village || a.hamlet || a.municipality || a.county, a.state || a.region, a.country].filter(Boolean).join(', ') || display_name

/** A town or city, with suggestions from OpenStreetMap. Typing anything else is fine too. */
export default function PlaceField({ value, onChange, error }: { value: string; onChange: (place: string) => void; error?: string }) {
  const list = useId()
  const [found, setFound] = useState<string[]>([])
  const [at, setAt] = useState(-1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const search = useRef<AbortController>(undefined)
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      search.current?.abort()
    },
    []
  )

  const type = (text: string) => {
    onChange(text)
    clearTimeout(timer.current)
    search.current?.abort()
    setAt(-1)
    if (text.trim().length < 3) return setFound([])
    timer.current = setTimeout(async () => {
      const ask = (search.current = new AbortController())
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(text.trim())}`, {
          signal: ask.signal,
          headers: { 'Accept-Language': 'en' },
        })
        const places: Found[] = res.ok ? await res.json() : []
        setFound([...new Set(places.map(nameOf))])
      } catch {
        // No suggestions. What they typed still counts.
      }
    }, 400)
  }
  const pick = (place: string) => {
    onChange(place)
    setFound([])
    setAt(-1)
  }
  const keys = (e: KeyboardEvent) => {
    if (found.length === 0) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((at + (e.key === 'ArrowDown' ? 1 : found.length + (at < 0 ? 1 : 0) - 1)) % found.length)
    } else if (e.key === 'Enter' && at >= 0) {
      e.preventDefault()
      pick(found[at])
    } else if (e.key === 'Escape') setFound([])
  }

  return (
    <div className={s.place} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFound([])}>
      <Field
        label="Where are you? (optional)"
        lead={<MapPin size={20} aria-hidden />}
        placeholder="Town or city"
        autoComplete="off"
        role="combobox"
        aria-expanded={found.length > 0}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={at >= 0 ? `${list}-${at}` : undefined}
        value={value}
        error={error}
        hint="Everyone can see this. A town or city is enough, so leave out your street."
        onChange={(e) => type(e.target.value)}
        onKeyDown={keys}
      />
      {found.length > 0 && (
        <ul id={list} role="listbox" aria-label="Places">
          {found.map((place, i) => (
            <li key={place} id={`${list}-${i}`} role="option" aria-selected={i === at} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(place)}>
              {place}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
