import type { Metadata } from 'next'
import Leaders from '@/components/volunteer/Leaders'

export const metadata: Metadata = { title: 'Who gives most' }

export default function Page() {
  return <Leaders />
}
