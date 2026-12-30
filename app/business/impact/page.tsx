import type { Metadata } from 'next'
import Desk from '@/components/business/Desk'

export const metadata: Metadata = { title: 'Your business’s results' }

export default function Page() {
  return <Desk tab="results" />
}
