import type { Metadata } from 'next'
import Success from '@/components/sponsor/Success'

export const metadata: Metadata = { title: 'Thank you', referrer: 'no-referrer', robots: { index: false } }

export default async function Page({ params, searchParams }: { params: Promise<{ sponsorshipId: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const { key } = await searchParams
  return <Success id={(await params).sponsorshipId} access={typeof key === 'string' ? key : undefined} />
}
