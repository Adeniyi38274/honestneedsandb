import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import ClaimDraw from '@/components/win/ClaimDraw'

export const metadata: Metadata = { title: 'Claim your prize' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <ProtectedRoute>
      <ClaimDraw id={id} />
    </ProtectedRoute>
  )
}
