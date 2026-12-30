import type { Metadata } from 'next'
import Watch from '@/components/video/Watch'

export const metadata: Metadata = { title: 'Video' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Watch id={(await params).id} />
}
