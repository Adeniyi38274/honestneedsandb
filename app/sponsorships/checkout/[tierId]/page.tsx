import type { Metadata } from 'next'
import Checkout from '@/components/sponsor/Checkout'

export const metadata: Metadata = { title: 'Sponsor checkout' }

export default async function Page({ params }: { params: Promise<{ tierId: string }> }) {
  return <Checkout tierId={(await params).tierId} />
}
