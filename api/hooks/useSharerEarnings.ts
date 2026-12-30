import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'

export interface SharerEarnings {
  balance_cents: number
  available_cents: number
  pending_cents: number
  reserved_cents: number
  total_earned_cents: number
  currency: string
}

/** What the signed-in person has earned by sharing. A failed request is an error, never a balance of zero. */
export const useSharerEarnings = () => {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['sharer', 'earnings', 'available', userId],
    queryFn: async (): Promise<SharerEarnings> => (await apiClient.get<{ data: SharerEarnings }>('/sharer/earnings/available')).data.data,
    enabled: !!userId,
    staleTime: 60 * 1000,
  })
}
