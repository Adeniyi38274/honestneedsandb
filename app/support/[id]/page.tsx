import type { Metadata } from 'next'
import { Thread } from '@/components/support/Support'

export const metadata: Metadata = { title: 'Your message' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Thread id={(await params).id} />
}
