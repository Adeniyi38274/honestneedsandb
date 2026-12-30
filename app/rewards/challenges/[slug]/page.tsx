import type { Metadata } from 'next'
import { Challenge } from '@/components/rewards/Challenges'

export const metadata: Metadata = { title: 'Challenge' }

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <Challenge slug={slug} />
}
