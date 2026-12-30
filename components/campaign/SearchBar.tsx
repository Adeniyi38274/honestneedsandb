'use client'

import { useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import s from './browse.module.css'

interface SearchBarProps {
  value: string
  onSearch: (query: string) => void
  placeholder?: string
}

/**
 * Searches shortly after typing stops, and only when the words really changed.
 * The field keeps its own text, so anything typed while the page is still
 * starting up is searched rather than wiped.
 */
export function SearchBar({ value, onSearch, placeholder = 'Search campaigns' }: SearchBarProps) {
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const started = useRef(false)

  useEffect(() => {
    const field = input.current
    if (!field) return
    const typed = field.value.trim()
    const early = !started.current && typed && typed !== value
    started.current = true
    if (early) onSearch(typed)
    // Follow changes made elsewhere, such as "Clear all".
    else if (typed !== value) field.value = value
  }, [value, onSearch])

  useEffect(() => () => clearTimeout(timer.current), [])

  const search = (wait: number) => {
    clearTimeout(timer.current)
    const run = () => {
      const words = input.current?.value.trim() ?? ''
      if (words !== value) onSearch(words)
    }
    if (wait) timer.current = setTimeout(run, wait)
    else run()
  }

  return (
    <form
      role="search"
      className={s.search}
      onSubmit={(e) => {
        e.preventDefault()
        search(0)
      }}
    >
      <Search size={20} aria-hidden />
      <input
        ref={input}
        type="search"
        enterKeyHint="search"
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={() => search(350)}
      />
      <button
        type="button"
        aria-label="Clear search"
        onClick={() => {
          if (input.current) {
            input.current.value = ''
            input.current.focus()
          }
          search(0)
        }}
      >
        <X size={18} />
      </button>
    </form>
  )
}
