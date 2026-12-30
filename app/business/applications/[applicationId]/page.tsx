import type { Metadata } from 'next'
import { Applicant } from '@/components/business/Applicants'

export const metadata: Metadata = { title: 'Application' }

export default async function Page({ params }: { params: Promise<{ applicationId: string }> }) {
  return <Applicant id={(await params).applicationId} />
}
