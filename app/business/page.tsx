import type { Metadata } from 'next'
import Directory from '@/components/business/Directory'

export const metadata: Metadata = { title: 'Businesses that give back' }

export default function Page() {
  return <Directory />
}
