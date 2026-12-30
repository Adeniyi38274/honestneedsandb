import type { ReactNode } from 'react'
import Footer from '@/components/layout/Footer'

// Header, providers, pop-up messages and metadata all come from app/layout.js.
export default function InfoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <Footer />
    </>
  )
}
