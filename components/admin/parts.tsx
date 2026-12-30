'use client'

import type { ReactNode } from 'react'
import { ShieldX } from 'lucide-react'
import { PageLoader } from '@/components/StatePage'
import { whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import type { Pagination } from '@/api/services/adminService'
import { isNotSetUp } from '@/lib/api'
import { noAccess, stateOf, type Tone } from './data'
import s from './admin.module.css'

export function Top({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  )
}

export function State({ of, as }: { of?: string | null; as?: [string, Tone] }) {
  const [label, tone] = as ?? stateOf(of)
  return (
    <span className={s.state} data-tone={tone || undefined}>
      {label}
    </span>
  )
}

type Query<T> = { data: T | undefined; isError: boolean; error: unknown; refetch: () => unknown; isPlaceholderData?: boolean }

/** Waiting, not allowed, didn't load, or the thing itself. */
export function Load<T>({ from, what, children }: { from: Query<T>; what: string; children: (data: T) => ReactNode }) {
  if (from.data !== undefined && from.data !== null) return <>{children(from.data)}</>
  if (!from.isError) return <PageLoader label={`Loading ${what}`} />
  return (
    <div className={s.none} role="alert">
      {noAccess(from.error) ? (
        <p>
          <ShieldX size={22} aria-hidden style={{ verticalAlign: '-4px', marginRight: 10 }} />
          Your staff role doesn’t include {what}. A lead admin can change that.
        </p>
      ) : isNotSetUp(from.error) ? (
        <p>This needs an outside service that isn’t connected yet. Ask whoever runs your server to set it up.</p>
      ) : (from.error as { response?: { status?: number } })?.response?.status === 404 ? (
        <p>We couldn’t find {what}. It may have been removed, or the link may be wrong.</p>
      ) : (
        <>
          <p>We couldn’t load {what}.</p>
          <Button onClick={() => from.refetch()} style={{ marginTop: 16 }}>
            Try again
          </Button>
        </>
      )}
    </div>
  )
}

export const None = ({ children }: { children: ReactNode }) => <p className={s.none}>{children}</p>

export function Pager({ of, onPage }: { of?: Pagination; onPage: (page: number) => void }) {
  if (!of || of.totalPages <= 1) return null
  const go = (to: number) => {
    onPage(to)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <nav className={s.pager} aria-label="Pages">
      <span>
        Page {whole(of.page)} of {whole(of.totalPages)}, {whole(of.total)} in all
      </span>
      <div>
        <Button variant="secondary" disabled={of.page <= 1} onClick={() => go(of.page - 1)}>
          Back
        </Button>
        <Button variant="secondary" disabled={of.page >= of.totalPages} onClick={() => go(of.page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}

export interface Col<T> {
  head: string
  cell: (row: T) => ReactNode
  num?: boolean
}

/** The first column names the row. */
export function Table<T>({ cols, rows, id, label }: { cols: Col<T>[]; rows: T[]; id: (row: T, i: number) => string; label: string }) {
  const [first, ...rest] = cols
  return (
    <table className={s.table} aria-label={label}>
      <thead>
        <tr>
          {cols.map((c) => (
            <th key={c.head} scope="col" data-num={c.num || undefined}>
              {c.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={id(row, i)}>
            <th scope="row">{first.cell(row)}</th>
            {rest.map((c) => (
              <td key={c.head} data-label={c.head} data-num={c.num || undefined}>
                <span>{c.cell(row)}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Pairs({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className={s.pairs}>
      {rows
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  )
}

export { Ask, type Question } from '@/components/ui/Ask'
