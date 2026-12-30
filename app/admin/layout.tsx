import { Suspense, type ReactNode } from 'react'
import Frame from '@/components/admin/Frame'
import { PageLoader } from '@/components/StatePage'

export const metadata = { robots: { index: false } }

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Frame>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </Frame>
  )
}
