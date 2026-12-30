import type { Metadata } from 'next'
import { Invitations } from '@/components/volunteer/Jobs'

export const metadata: Metadata = { title: 'Your invitations' }

export default function Page() {
  return <Invitations />
}
