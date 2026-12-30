import type { Metadata } from 'next'
import Desk, { type Tab } from '@/components/business/Desk'

export const metadata: Metadata = { title: 'Your business' }

const TABS: Tab[] = ['home', 'edit', 'jobs', 'giveaways', 'verify']

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams
  return <Desk tab={TABS.find((t) => t === tab) ?? 'home'} />
}
