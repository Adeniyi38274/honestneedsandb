import type { Metadata } from 'next'
import Assistant from '@/components/assist/Assistant'

export const metadata: Metadata = { title: 'Assistant' }

export default function CreatorAIPage() {
  return <Assistant />
}
