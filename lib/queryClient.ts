import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
    },
    mutations: {
      // Never repeat an action by itself. A donation, boost or message that was
      // slow to answer may have gone through, and would then happen twice.
      retry: false,
    },
  },
})
