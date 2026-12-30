import type { ReactNode } from 'react'
import Link from 'next/link'
import s from './StatePage.module.css'

/** Shared layout for pages that explain a dead end and offer a way on. */
export default function StatePage({ sign, title, children, actions }: { sign: ReactNode; title: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className={s.page}>
      <div className={s.inner}>
        <div className={s.copy}>
          <h1>{title}</h1>
          {typeof children === 'string' ? <p>{children}</p> : children}
          <div className={s.actions}>{actions}</div>
          <p className={s.help}>
            Still stuck? <Link href="/contact">Contact us</Link>
          </p>
        </div>
        <div className={s.scene} aria-hidden="true">
          <div className={s.sheets}>
            <div className={s.sheet} />
            <div className={s.sheet} />
            <div className={s.sheet}>{sign}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** `show` puts the words on screen too, for waits long enough to wonder about. */
export function PageLoader({ label = 'Loading', show = false }: { label?: string; show?: boolean }) {
  return (
    <div className={s.loading} role="status">
      <div className={s.deck} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <span className={show ? s.waiting : 'sr-only'}>{label}</span>
    </div>
  )
}
