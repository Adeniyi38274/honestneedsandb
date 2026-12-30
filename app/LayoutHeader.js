'use client'

import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'

// The landing page has its own header, and sign-in screens have none: they do
// one job, and a second set of "Log in" buttons above the form is confusing.
const NO_HEADER = ['/login', '/register', '/forgot-password', '/reset-password', '/verify/email']

export default function LayoutHeader() {
  const pathname = usePathname() || '/'
  if (pathname === '/' || NO_HEADER.some((r) => pathname === r || pathname.startsWith(r + '/'))) return null

  // Shown to visitors too: a shared campaign link is how most people first
  // arrive, and they need a way to the rest of the site.
  return <Navbar />
}
