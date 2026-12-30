import type { Metadata } from 'next'
import MeetPeople from '@/components/rewards/MeetPeople'

export const metadata: Metadata = { title: 'Meet people' }

export default function Page() {
  return <MeetPeople />
}
