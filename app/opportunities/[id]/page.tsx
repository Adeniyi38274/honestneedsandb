import type { Metadata } from 'next'
import { Opportunity } from '@/components/volunteer/Opportunities'

export const metadata: Metadata = { title: 'Volunteer job' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Opportunity id={(await params).id} />
}
