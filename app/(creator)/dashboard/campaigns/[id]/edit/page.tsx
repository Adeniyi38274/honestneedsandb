import { Suspense } from 'react'
import type { Metadata } from 'next'
import EditCampaign from '@/components/create/EditCampaign'

export const metadata: Metadata = { title: 'Edit campaign' }

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Suspense>
      <EditCampaign id={id} />
    </Suspense>
  )
}
