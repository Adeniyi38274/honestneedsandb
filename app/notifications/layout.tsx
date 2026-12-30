'use client'

import type { ReactNode } from 'react'
import { ProtectedRoute } from '@/components/ProtectedRoute'

/** Open to every signed-in person: the bell and bottom bar lead here for all roles. */
export default function Layout({ children }: { children: ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>
}
