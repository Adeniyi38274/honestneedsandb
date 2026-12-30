import type { Metadata } from 'next'
import Winners from '@/components/business/Winners'

export const metadata: Metadata = { title: 'Winners' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Winners id={(await params).id} />
}
