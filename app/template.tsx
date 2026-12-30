'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'

/** Pages settle in as you move between them. The landing page has its own entrance. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className={usePathname() === '/' ? undefined : 'hn-page'}>{children}</div>
}
