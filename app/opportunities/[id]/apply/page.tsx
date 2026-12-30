import type { Metadata } from 'next'
import Apply from '@/components/volunteer/Apply'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'Apply to help' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <ProtectedRoute>
      <Apply id={(await params).id} />
    </ProtectedRoute>
  )
}
