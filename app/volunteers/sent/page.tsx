import type { Metadata } from 'next'
import { Sent } from '@/components/volunteer/Jobs'

export const metadata: Metadata = { title: 'Invitations you’ve sent' }

export default function Page() {
  return <Sent />
}
