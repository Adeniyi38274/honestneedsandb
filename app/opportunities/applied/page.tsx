import type { Metadata } from 'next'
import { Applied } from '@/components/volunteer/Opportunities'

export const metadata: Metadata = { title: 'Your applications' }

export default function Page() {
  return <Applied />
}
