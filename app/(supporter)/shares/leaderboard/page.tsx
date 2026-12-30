import type { Metadata } from 'next'
import ShareLeaders from '@/components/shares/ShareLeaders'

export const metadata: Metadata = { title: 'Who shares most' }

export default function Page() {
  return <ShareLeaders />
}
