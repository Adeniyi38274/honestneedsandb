import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { PageLoader } from '@/components/StatePage'
import { ProfileDashboard } from '@/features/profile'

export const metadata: Metadata = { title: 'Your profile', robots: { index: false } }

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<PageLoader label="Loading your profile" />}>
        <ProfileDashboard />
      </Suspense>
    </ProtectedRoute>
  )
}
