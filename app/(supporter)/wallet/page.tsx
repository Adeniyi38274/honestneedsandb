import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import WalletPage from '@/components/pay/WalletPage'

export const metadata: Metadata = { title: 'Wallet' }

/** Anyone who shares can earn, so this isn't limited to creators. */
export default function Wallet() {
  return (
    <ProtectedRoute>
      <WalletPage />
    </ProtectedRoute>
  )
}
