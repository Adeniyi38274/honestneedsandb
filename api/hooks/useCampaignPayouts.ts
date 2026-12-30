/**
 * Campaign Payout Management Hooks
 * Creator side: View and manage sharer withdrawal requests
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'

// ============================================================================
// TYPES
// ============================================================================

export type PayoutState = 'pending' | 'disputed' | 'paid' | 'cancelled'

/** One person's request, as far as this campaign is concerned. */
export interface SharerPayoutRequest {
  id: string
  amount: number
  amount_cents: number
  status: PayoutState
  slice_paid_at: string | null
  slice_reference: string | null
  slice_proof_url: string | null
  slice_received_at: string | null
  slice_reminder_count: number
  dispute_reason: string | null
  requested_at: string
  sharer: { id: string | null; name: string | null; username: string | null; avatar_url: string | null }
  /** Full details only while there's something to pay. */
  payment_method: Record<string, string | null | undefined> | null
}

export interface PayoutRequestPage {
  campaign: { id: string; title: string }
  withdrawals: SharerPayoutRequest[]
  pagination: { page: number; limit: number; total: number; pages: number }
}

export interface PayoutLedger {
  declared_budget: number
  funded_remaining: number
  /** Asked for and not yet paid. */
  owed_now: number
  /** Being questioned by the owner. */
  on_hold: number
  paid_via_payouts: number
}

export interface PayoutSummary {
  campaign?: { id: string; title: string }
  summary: Record<PayoutState, { count: number; amount: number }>
  ledger: PayoutLedger
}

// ============================================================================
// HOOKS
// ============================================================================

/** What sharers have asked this campaign for. 'actionable' leaves out what's settled. */
export const useCampaignPayoutRequests = (campaignId: string, status: 'actionable' | 'all' = 'actionable', page = 1, limit = 20) =>
  useQuery({
    queryKey: ['campaign', campaignId, 'payout-requests', status, page, limit],
    queryFn: async (): Promise<PayoutRequestPage> =>
      (await apiClient.get(`/campaigns/${campaignId}/payout-requests`, { params: { status, page, limit } })).data.data,
    staleTime: 30 * 1000,
  })

/**
 * Get summary of all payouts for a campaign
 */
export const useCampaignPayoutSummary = (campaignId: string | null) => {
  return useQuery({
    queryKey: ['campaign', campaignId, 'payout-summary'],
    queryFn: async () => {
      if (!campaignId) return null

      const { data } = await apiClient.get(`/campaigns/${campaignId}/payout-summary`)

      return data.data as PayoutSummary
    },
    enabled: !!campaignId,
    staleTime: 30 * 1000,
  })
}

/**
 * Mark a withdrawal as paid
 */
export const useMarkPayoutAsPaid = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      campaignId,
      withdrawalId,
      amountCents,
      transaction_id,
      proof
    }: {
      campaignId: string
      withdrawalId: string
      /** What the owner was shown, so a changed amount is never marked paid by mistake. */
      amountCents?: number
      transaction_id?: string
      proof?: File | null
    }) => {
      // F-2: send multipart so an optional proof screenshot (`image`) rides along.
      const form = new FormData()
      if (transaction_id) form.append('transaction_id', transaction_id)
      if (amountCents !== undefined) form.append('amount_cents', String(amountCents))
      if (proof) form.append('image', proof, proof.name)
      const { data } = await apiClient.patch(
        `/campaigns/${campaignId}/payouts/${withdrawalId}/mark-paid`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      return data.data
    },
    onSuccess: (_, { campaignId }) => {
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-requests'] })
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-summary'] })
      queryClient.invalidateQueries({ queryKey: ['creator', 'owed-payouts'] })
    }
  })
}

/**
 * F-1: Cross-campaign "amount owed" — all this creator's pending sharer payouts.
 */
export interface OwedPayoutItem {
  withdrawal_id: string
  campaign_id: string
  campaign_title: string
  amount: number
  requested_at: string
  age_days: number
  reminder_count: number
  sharer: { id: string | null; name: string | null; username: string | null; avatar_url: string | null }
  payment_method: { type: string }
}

export const useCreatorOwedPayouts = () => {
  return useQuery({
    queryKey: ['creator', 'owed-payouts'],
    queryFn: async (): Promise<{ total_owed: number; count: number; items: OwedPayoutItem[] }> => {
      const { data } = await apiClient.get('/campaigns/creator/owed')
      return data.data
    },
    staleTime: 2 * 60 * 1000,
  })
}

/**
 * Trust-based proof view: a sharer's shares/clicks/conversions and the reward
 * owed/paid for this campaign — what the creator inspects before paying.
 */
export interface SharerTracking {
  campaign: { id: string; title: string }
  sharer: { id: string | null; name: string | null; username: string | null; avatar_url: string | null }
  share_summary: { total_shares: number; total_clicks: number; total_conversions: number }
  conversions: Array<{
    reward_id: string
    reward_status: 'owed' | 'paid' | 'pending_hold' | 'approved'
    reward_amount_cents: number
    channel: string | null
    earned_at: string
    donation: { amount_cents: number | null; donated_at: string | null }
  }>
  totals: { owed_cents: number; paid_cents: number }
}

export const useSharerTracking = (campaignId: string | null, sharerId: string | null) => {
  return useQuery({
    queryKey: ['campaign', campaignId, 'sharer-tracking', sharerId],
    queryFn: async (): Promise<SharerTracking | null> => {
      if (!campaignId || !sharerId) return null
      const { data } = await apiClient.get(`/campaigns/${campaignId}/sharers/${sharerId}/tracking`)
      return data.data as SharerTracking
    },
    enabled: !!campaignId && !!sharerId,
    staleTime: 2 * 60 * 1000,
  })
}

/**
 * Creator disputes a payout slice they believe is fraudulent/incorrect.
 */
export const useDisputePayout = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      campaignId,
      withdrawalId,
      reason
    }: {
      campaignId: string
      withdrawalId: string
      reason: string
    }) => {
      const { data } = await apiClient.post(
        `/campaigns/${campaignId}/payouts/${withdrawalId}/dispute`,
        { reason }
      )
      return data.data
    },
    onSuccess: (_, { campaignId }) => {
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-requests'] })
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-summary'] })
      queryClient.invalidateQueries({ queryKey: ['creator', 'owed-payouts'] })
    }
  })
}

/** The owner no longer has a question, so the request goes back to waiting to be paid. */
export const useWithdrawDispute = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ campaignId, withdrawalId }: { campaignId: string; withdrawalId: string }) => {
      await apiClient.post(`/campaigns/${campaignId}/payouts/${withdrawalId}/dispute/withdraw`)
    },
    onSettled: (_data, _error, { campaignId }) => {
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-requests'] })
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'payout-summary'] })
      queryClient.invalidateQueries({ queryKey: ['creator', 'owed-payouts'] })
    },
  })
}
