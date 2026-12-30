import type { Metadata } from 'next'
import Profile from '@/components/business/Profile'

export const metadata: Metadata = { title: 'Business' }

export default async function Page({ params }: { params: Promise<{ idOrSlug: string }> }) {
  return <Profile id={(await params).idOrSlug} />
}
