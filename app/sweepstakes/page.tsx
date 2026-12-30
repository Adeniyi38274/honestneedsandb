import type { Metadata } from 'next'
import Sweepstakes from '@/components/win/Sweepstakes'

export const metadata: Metadata = { title: 'Monthly draw' }

export default function Page() {
  return <Sweepstakes />
}
