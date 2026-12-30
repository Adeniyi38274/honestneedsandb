import type { Metadata } from 'next'
import Onboard from '@/components/sponsor/Onboard'

export const metadata: Metadata = { title: 'Finish your plaque', referrer: 'no-referrer', robots: { index: false } }

export default async function Page({ params, searchParams }: { params: Promise<{ sponsorshipId: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const { key } = await searchParams
  return <Onboard id={(await params).sponsorshipId} access={typeof key === 'string' ? key : undefined} />
}
