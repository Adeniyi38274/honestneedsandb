/**
 * What came of shared links: visits, and the gifts that followed.
 * The server records these itself when a link is opened or a gift is confirmed.
 */
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export interface MyReach {
  total_shares: number
  total_clicks: number
  total_conversions: number
  by_channel: Record<string, { share_count: number; total_clicks: number; total_conversions: number }>
}

/** For a campaign's owner. */
export function useCampaignConversionAnalytics(campaignId: string, enabled = true) {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['campaign', campaignId, 'conversions'],
    queryFn: async () => (await apiClient.get(`/campaigns/${campaignId}/analytics/conversions`)).data,
    enabled: enabled && !!campaignId && !!userId,
    staleTime: 60 * 1000,
  })
}

/** For the signed-in person, across every link they've shared. */
export function useSupporterConversionAnalytics() {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['supporter', 'conversion-analytics', userId],
    queryFn: async (): Promise<{ data: MyReach }> => (await apiClient.get('/user/conversion-analytics')).data,
    enabled: !!userId,
    staleTime: 60 * 1000,
  })
}
