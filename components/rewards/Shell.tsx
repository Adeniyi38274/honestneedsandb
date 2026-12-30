'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowLeft, CloudOff } from 'lucide-react'
import a from '@/components/account/account.module.css'
import StatePage from '@/components/StatePage'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import s from './rewards.module.css'

/** Heading and way back, shared by every page under Rewards. */
export default function Shell({ title, lead, back = ['/rewards', 'Rewards'], children }: { title: ReactNode; lead?: ReactNode; back?: [string, string]; children: ReactNode }) {
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.top}>
          <Link href={back[0]} className={st.back}>
            <ArrowLeft size={20} aria-hidden /> {back[1]}
          </Link>
          <h1>{title}</h1>
          {lead && <p className={a.lead}>{lead}</p>}
        </header>
        {children}
      </div>
    </div>
  )
}

/** Shown in place of anything that needs an account. Logging in comes back here. */
export function SignIn({ children }: { children: ReactNode }) {
  const here = usePathname()
  return (
    <div>
      <p className={a.lead}>{children}</p>
      <div className={a.buttons} style={{ marginTop: 24 }}>
        <Button as="link" href={`/login?redirect=${encodeURIComponent(here)}`} size="lg">
          Log in
        </Button>
        <Button as="link" href={`/register?redirect=${encodeURIComponent(here)}`} size="lg" variant="secondary">
          Create an account
        </Button>
      </div>
    </div>
  )
}

export function Failed({ what, retry }: { what: string; retry: () => void }) {
  return (
    <StatePage sign={<CloudOff size={64} />} title={`We couldn’t load ${what}`} actions={<Button size="lg" onClick={retry}>Try again</Button>}>
      Check your connection, then try again.
    </StatePage>
  )
}
