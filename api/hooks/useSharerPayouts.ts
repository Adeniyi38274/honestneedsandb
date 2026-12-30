/**
 * useSharerPayouts (F-3)
 * The sharer's payout claims with per-campaign timeline slices, plus the action
 * to confirm a slice was received.
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'

export interface SharerPayoutSlice {
  campaign_id: string
  campaign_title: string
  creator_name: string
  amount: number
  status: 'pending' | 'disputed' | 'paid' | 'cancelled'
  requested_at: string
  paid_at: string | null
  received_at: string | null
  cancelled_at: string | null
  reference: string | null
  proof_url: string | null
  /** What the owner wrote when they questioned this payment. */
  dispute_reason: string | null
}

export interface SharerPayout {
  withdrawal_id: string
  status: string
  amount: number
  requested_at: string
  payment_type: string
  slices: SharerPayoutSlice[]
}

export const useSharerPayouts = () => {
  return useQuery({
    queryKey: ['sharer', 'payouts'],
    queryFn: async (): Promise<SharerPayout[]> => {
      const { data } = await apiClient.get('/sharer/payouts')
      return data.data?.items || []
    },
    staleTime: 60 * 1000,
  })
}

export const useConfirmPayoutReceived = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ withdrawalId, campaignId }: { withdrawalId: string; campaignId: string }) => {
      const { data } = await apiClient.post(
        `/sharer/payouts/${withdrawalId}/campaigns/${campaignId}/received`
      )
      return data.data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sharer'] })
      qc.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}

/** Takes back a request that hasn't been paid. The money is ready to ask for again. */
export const useCancelPayout = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ withdrawalId, campaignId }: { withdrawalId: string; campaignId: string }) => {
      await apiClient.post(`/sharer/payouts/${withdrawalId}/campaigns/${campaignId}/cancel`)
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['sharer'] })
      qc.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}
