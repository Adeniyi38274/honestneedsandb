import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Donations from '@/components/give/Donations'

export const metadata: Metadata = { title: 'My donations' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Donations />
    </ProtectedRoute>
  )
}
