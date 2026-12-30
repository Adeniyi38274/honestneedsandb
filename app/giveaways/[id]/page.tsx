import type { Metadata } from 'next'
import { Giveaway } from '@/components/win/Giveaways'

export const metadata: Metadata = { title: 'Giveaway' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <Giveaway id={id} />
}
