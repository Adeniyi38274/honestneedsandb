import type { Metadata } from 'next'
import PayCampaign from '@/components/pay/PayCampaign'

export const metadata: Metadata = { title: 'Pay sharers' }

export default async function CampaignPayoutsPage({ params }: { params: Promise<{ campaignId: string }> }) {
  return <PayCampaign id={(await params).campaignId} />
}
