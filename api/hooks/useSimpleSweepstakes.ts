import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getApiErrorMessage } from '@/lib/api'
import { toast } from 'react-toastify'
import * as sweepstakesService from '../services/simpleSweepstakesService'
import type {
  Sweepstakes,
  WinnerCheckResult,
  PrizeClaimRequest,
  PrizeClaimResponse,
} from '../services/simpleSweepstakesService'

/**
 * React Query hooks for simplified sweepstakes system (v2)
 * Manages state, caching, and mutations for monthly random drawing
 */

// Query key factory for consistent cache management
const sweepstakesKeys = {
  all: ['sweepstakes-v2'],
  current: () => [...sweepstakesKeys.all, 'current'],
  winner: (sweepstakesId: string) => [...sweepstakesKeys.all, 'winner', sweepstakesId],
  claims: (sweepstakesId: string) => [...sweepstakesKeys.all, 'claims', sweepstakesId],
}

// ============================================
// PUBLIC HOOKS
// ============================================

/**
 * Get current active sweepstakes drawing
 * Cache stale time: 5 minutes (drawing details don't change often)
 */
export function useCurrentSweepstakes() {
  return useQuery({
    queryKey: sweepstakesKeys.current(),
    queryFn: () => sweepstakesService.getCurrentSweepstakes(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Get all sweepstakes (admin)
 * Cache stale time: 2 minutes
 */
export function useAllSweepstakes() {
  return useQuery({
    queryKey: [...sweepstakesKeys.all, 'list'],
    queryFn: () => sweepstakesService.getAllSweepstakes(),
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Check if current user won the drawing
 * No caching - always fresh (user state can change)
 */
export function useCheckWinner(sweepstakesId: string | null) {
  return useQuery({
    queryKey: sweepstakesKeys.winner(sweepstakesId || ''),
    queryFn: () => sweepstakesService.checkWinner(sweepstakesId!),
    enabled: !!sweepstakesId,
    staleTime: 1 * 60 * 1000, // 1 minute
    gcTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Claim prize mutation
 */
export function useClaimPrize() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ sweepstakesId, paymentDetails }: {
      sweepstakesId: string
      paymentDetails: PrizeClaimRequest
    }) => sweepstakesService.claimPrize(sweepstakesId, paymentDetails),
    onSuccess: (response, variables) => {
      toast.success('Your claim has been sent')

      // Invalidate winner check to reflect new claim status
      queryClient.invalidateQueries({
        queryKey: sweepstakesKeys.winner(variables.sweepstakesId),
      })
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Your claim wasn’t sent. Try again.'))
    },
  })
}

// ============================================
// ADMIN HOOKS
// ============================================



/**
 * Get claims for sweepstakes (admin)
 */
export function useClaimsForSweepstakes(sweepstakesId: string) {
  return useQuery({
    queryKey: sweepstakesKeys.claims(sweepstakesId),
    queryFn: () => sweepstakesService.getClaimsForSweepstakes(sweepstakesId),
    enabled: !!sweepstakesId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

/** What staff can do with a draw. Each one refreshes every list of draws and claims. */
export function useSweepstakesActions() {
  const queryClient = useQueryClient()
  const then = async (work: Promise<unknown>) => {
    await work
    await queryClient.invalidateQueries({ queryKey: sweepstakesKeys.all })
  }
  return {
    create: (month: string, prizeCents: number) => then(sweepstakesService.createSweepstakes(month, prizeCents)),
    draw: (id: string) => then(sweepstakesService.selectWinner(id)),
    approve: (id: string, claimId: string) => then(sweepstakesService.approveClaim(id, claimId)),
    reject: (id: string, claimId: string, rejectionReason: string, final = false) => then(sweepstakesService.rejectClaim(id, claimId, { rejectionReason, final })),
    paid: (id: string, claimId: string) => then(sweepstakesService.markClaimPaid(id, claimId)),
    cancel: (id: string) => then(sweepstakesService.cancelSweepstakes(id)),
  }
}
