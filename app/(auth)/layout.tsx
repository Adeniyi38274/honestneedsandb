import type { Metadata } from 'next'
import type { ReactNode } from 'react'

// Reset links carry a one-time code in the address, so it must never be passed
// on to another site as the referring page.
export const metadata: Metadata = {
  title: 'Your account',
  referrer: 'no-referrer',
  robots: { index: false },
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return children
}
