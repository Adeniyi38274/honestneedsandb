import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Wins from '@/components/win/Wins'

export const metadata: Metadata = { title: 'My wins' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Wins />
    </ProtectedRoute>
  )
}
