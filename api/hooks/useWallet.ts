/**
 * What someone has earned by sharing, and what they've been paid.
 */

import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface WalletBalance {
  balance_cents: number
  available_cents: number
  pending_cents: number
  reserved_cents: number
  total_earned_cents: number
  total_withdrawn_cents: number
  currency: string
}

export interface Transaction {
  id: string
  type: 'reward' | 'commission' | 'deposit' | 'withdrawal'
  amount: number
  description: string
  status: 'completed' | 'pending' | 'failed'
  reference: string
  created_at: string
}

// ============================================================================
// WALLET HOOKS
// ============================================================================

/**
 * Get wallet balance
 */
export const useWalletBalance = () => {
  return useQuery({
    queryKey: ['wallet', 'balance'],
    queryFn: async () => {
      const { data } = await apiClient.get('/wallet/balance')
      return data.balance as WalletBalance
    },
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000
  })
}

/**
 * Get transaction history
 */
export const useTransactionHistory = (page = 1, limit = 20, type = 'all') => {
  return useQuery({
    queryKey: ['wallet', 'transactions', page, limit, type],
    queryFn: async () => {
      const { data } = await apiClient.get('/wallet/transactions', {
        params: { page, limit, type }
      })
      return {
        transactions: data.transactions as Transaction[],
        pagination: data.pagination
      }
    },
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000
  })
}
