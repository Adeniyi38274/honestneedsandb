import type { Metadata } from 'next'
import { Team } from '@/components/rewards/Teams'

export const metadata: Metadata = { title: 'Team' }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <Team slug={slug} />
}
