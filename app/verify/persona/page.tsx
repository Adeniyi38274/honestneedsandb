import type { Metadata } from 'next'
import HostedCheck from '@/features/profile/components/HostedCheck'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Verify your identity', robots: { index: false } }

export default function VerifyPersonaPage() {
  return (
    <ProtectedRoute>
      <HostedCheck />
    </ProtectedRoute>
  )
}
