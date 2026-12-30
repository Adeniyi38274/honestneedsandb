import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { PageLoader } from '@/components/StatePage'
import { ProfileSetupWizard } from '@/features/profile'

export const metadata: Metadata = { title: 'Edit your profile', robots: { index: false } }

export default function ProfileSetupPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<PageLoader label="Loading your profile" />}>
        <ProfileSetupWizard />
      </Suspense>
    </ProtectedRoute>
  )
}
