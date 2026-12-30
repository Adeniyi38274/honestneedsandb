import type { Metadata } from 'next'
import { Applicants } from '@/components/business/Applicants'

export const metadata: Metadata = { title: 'Who applied' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Applicants id={(await params).id} />
}
