import type { Metadata } from 'next'
import Person from '@/components/volunteer/Person'

export const metadata: Metadata = { title: 'Volunteer' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Person id={(await params).id} />
}
