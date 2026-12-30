import type { Metadata } from 'next'
import VideoRewards from '@/components/rewards/VideoRewards'

export const metadata: Metadata = { title: 'Video rewards' }

export default function Page() {
  return <VideoRewards />
}
