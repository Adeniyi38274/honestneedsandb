'use client'

import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import a from '@/components/account/account.module.css'
import s from '@/components/support/support.module.css'

const words = (node: ReactNode): string => (typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(words).join('') : isValidElement<{ children?: ReactNode }>(node) ? words(node.props.children) : '')

/** Policy pages: the text as written, with a contents list that follows along. */
export default function PolicyLayout({ title, lastUpdated, children }: { title: string; lastUpdated: string; children: ReactNode }) {
  const text = useRef<HTMLDivElement>(null)
  const toc = useRef<HTMLDetailsElement>(null)
  const [here, setHere] = useState('part-1')
  const parts: [id: string, name: string][] = []
  const body = Children.map(children, (child) => {
    if (!isValidElement(child) || child.type !== 'h2') return child
    const heading = child as ReactElement<{ id?: string; children?: ReactNode }>
    const id = heading.props.id ?? `part-${parts.length + 1}`
    parts.push([id, words(heading.props.children)])
    return cloneElement(heading, { id })
  })
  useEffect(() => {
    const heads = [...(text.current?.querySelectorAll('h2[id]') ?? [])]
    const look = () => {
      const passed = heads.filter((h) => h.getBoundingClientRect().top < innerHeight * 0.35)
      setHere((passed.at(-1) ?? heads[0])?.id ?? '')
    }
    look()
    addEventListener('scroll', look, { passive: true })
    return () => removeEventListener('scroll', look)
  }, [])
  // Always open beside the text on a computer; a phone starts with it folded away.
  useEffect(() => {
    const wide = matchMedia('(min-width: 1001px)')
    const set = () => {
      if (toc.current) toc.current.open = wide.matches
    }
    set()
    wide.addEventListener('change', set)
    return () => wide.removeEventListener('change', set)
  }, [])
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.policyTop}>
          <h1>{title}</h1>
          <p>Last updated {lastUpdated}</p>
        </header>
        <div className={s.policy}>
          <details ref={toc} className={s.toc}>
            <summary>
              <span>{parts.find(([id]) => id === here)?.[1] ?? 'Contents'}</span>
              <ChevronDown size={22} aria-hidden />
            </summary>
            <nav aria-label="On this page">
              <ol>
                {parts.map(([id, name]) => (
                  <li key={id}>
                    <a
                      href={`#${id}`}
                      aria-current={id === here || undefined}
                      onClick={() => {
                        if (toc.current && !matchMedia('(min-width: 1001px)').matches) toc.current.open = false
                      }}
                    >
                      {name}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </details>
          <div ref={text} className={s.text}>
            {body}
          </div>
        </div>
      </div>
    </div>
  )
}
