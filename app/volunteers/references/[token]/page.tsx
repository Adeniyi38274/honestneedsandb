import type { Metadata } from 'next'
import { Letter } from '@/components/volunteer/References'

export const metadata: Metadata = { title: 'A reference letter' }

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  return <Letter token={(await params).token} />
}
