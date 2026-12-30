import { Suspense } from 'react'
import type { Metadata } from 'next'
import Upgrades from '@/components/community/Upgrades'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Help a campaign spread' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Suspense>
        <Upgrades />
      </Suspense>
    </ProtectedRoute>
  )
}
