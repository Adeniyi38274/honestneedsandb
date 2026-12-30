import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { IdentityVerificationWizard } from '@/features/profile'

export const metadata: Metadata = { title: 'Verify your identity', robots: { index: false } }

export default function VerifyIdentityPage() {
  return (
    <ProtectedRoute>
      <IdentityVerificationWizard />
    </ProtectedRoute>
  )
}
