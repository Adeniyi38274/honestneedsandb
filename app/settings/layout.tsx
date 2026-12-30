import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import s from '@/components/account/account.module.css'
import SettingsNav from '@/components/account/SettingsNav'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Settings', robots: { index: false } }

/** Open to every member: people who share campaigns need a payout method as much as creators do. */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <div className={s.page} data-quiet="">
        <div className={`${s.wrap} ${s.settings}`}>
          <SettingsNav />
          {children}
        </div>
      </div>
    </ProtectedRoute>
  )
}
