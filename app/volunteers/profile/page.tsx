import type { Metadata } from 'next'
import ProfileForm from '@/components/volunteer/ProfileForm'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Your volunteer profile' }

export default function Page() {
  return (
    <ProtectedRoute>
      <ProfileForm />
    </ProtectedRoute>
  )
}
