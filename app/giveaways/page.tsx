import type { Metadata } from 'next'
import { Giveaways } from '@/components/win/Giveaways'

export const metadata: Metadata = { title: 'Giveaways' }

export default function Page() {
  return <Giveaways />
}
