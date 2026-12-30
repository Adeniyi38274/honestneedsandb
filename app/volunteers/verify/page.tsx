import { Suspense } from 'react'
import type { Metadata } from 'next'
import Verify from '@/components/volunteer/Verify'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Approve hours' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Suspense>
        <Verify />
      </Suspense>
    </ProtectedRoute>
  )
}
