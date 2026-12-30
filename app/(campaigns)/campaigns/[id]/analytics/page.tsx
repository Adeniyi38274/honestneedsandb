import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import CampaignResults from '@/components/studio/CampaignResults'

export const metadata: Metadata = { title: 'Campaign results' }

export default async function CampaignAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <ProtectedRoute allowedRoles={['creator', 'admin']}>
      <CampaignResults id={id} />
    </ProtectedRoute>
  )
}
