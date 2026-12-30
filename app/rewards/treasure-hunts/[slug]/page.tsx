import type { Metadata } from 'next'
import { Hunt } from '@/components/rewards/Hunts'

export const metadata: Metadata = { title: 'Treasure hunt' }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <Hunt slug={slug} />
}
