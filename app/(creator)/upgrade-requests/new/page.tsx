import type { Metadata } from 'next'
import AskForUpgrade from '@/components/studio/AskForUpgrade'

export const metadata: Metadata = { title: 'Ask for an upgrade' }

export default function RequestUpgradePage() {
  return <AskForUpgrade />
}
