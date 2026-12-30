import type { Metadata } from 'next'
import Videos from '@/components/video/Videos'

export const metadata: Metadata = { title: 'Videos' }

export default function Page() {
  return <Videos />
}
