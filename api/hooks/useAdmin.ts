'use client'

import { useCallback } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminService } from '@/api/services/adminService'
import { getApiErrorMessage } from '@/lib/api'
import { toast } from 'react-toastify'

type Query = Record<string, string | number | boolean | undefined>

/** One staff query. Lists keep the last page on screen while the next one loads. */
const useStaff = <T>(name: string, params: unknown, queryFn: () => Promise<T>, options: { enabled?: boolean; staleTime?: number } = {}) =>
  useQuery({ queryKey: ['admin', name, params], queryFn, placeholderData: keepPreviousData, ...options })

/** After a decision, every list and count on the staff pages is out of date. */
export function useAdminRefresh() {
  const qc = useQueryClient()
  return useCallback(() => {
    void qc.invalidateQueries({ predicate: ({ queryKey: [area, name] }) => (area === 'admin' && name !== 'me') || area === 'campaigns' })
  }, [qc])
}

/** For actions that need no questions first: runs one, says how it went, and refreshes. */
export function useAdminDo() {
  const refresh = useAdminRefresh()
  return useCallback(
    async (work: () => Promise<unknown>, done: string) => {
      try {
        await work()
        toast.success(done)
        refresh()
        return true
      } catch (e) {
        toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.'))
        return false
      }
    },
    [refresh]
  )
}

export const useAdminMe = () => useQuery({ queryKey: ['admin', 'me'], queryFn: adminService.me, staleTime: 10 * 60_000, retry: false })
export const useAdminRoles = (enabled = true) => useStaff('roles', null, adminService.roles, { enabled, staleTime: 30 * 60_000 })
export const useAdminDashboard = (days = 30, enabled = true) => useStaff('dashboard', days, () => adminService.dashboard(days), { enabled, staleTime: 30_000 })
export const useAdminTimeseries = (days: number) => useStaff('timeseries', days, () => adminService.timeseries(days))
export const useAdminAnalytics = (period: string) => useStaff('analytics', period, () => adminService.analytics(period))
export const useAnalyticsRegions = (params: Query) => useStaff('regions', params, () => adminService.analyticsRegions(params))

export const useCampaignQueue = (params: Query) => useStaff('campaignQueue', params, () => adminService.campaignQueue(params))
export const useCampaignUpgrades = (params: Query) => useStaff('campaignUpgrades', params, () => adminService.campaignUpgrades(params))
export const useCampaignUpgradeStats = (params: Query) => useStaff('campaignUpgradeStats', params, () => adminService.campaignUpgradeStats(params))
/** Always asked for afresh: whether an upgrade is allowed can change at any moment. */
export const useCampaignUpgradeContext = (id: string) => useStaff('upgradeContext', id, () => adminService.campaignUpgradeContext(id), { staleTime: 0 })
export const useCampaignSupportBoosts = (id: string, params: Query) => useStaff('supportBoosts', [id, params], () => adminService.campaignSupportBoosts(id, params))
export const useFlaggedComments = (params: Query) => useStaff('comments', params, () => adminService.flaggedComments(params))

export const useAdminUsers = (params: Query, enabled = true) => useStaff('users', params, () => adminService.users(params), { enabled })
export const useAdminUserDetail = (id: string) => useQuery({ queryKey: ['admin', 'user', id], queryFn: () => adminService.userDetail(id) })
export const useAdminReports = (params: Query) => useStaff('reports', params, () => adminService.reports(params))

export const useFinanceOverview = () => useStaff('financeOverview', null, () => adminService.financeOverview({}))
export const useAdminTransactions = (params: Query) => useStaff('transactions', params, () => adminService.transactions(params))
export const usePeriodReport = (params: Query, enabled: boolean) => useStaff('periodReport', params, () => adminService.periodReport(params), { enabled })
export const useReconciliation = (params: Query, enabled: boolean) => useStaff('reconcile', params, () => adminService.reconcile(params), { enabled })

export const useVerifications = (params: Query) => useStaff('verifications', params, () => adminService.verifications(params))
export const useVerificationDetail = (id: string) => useQuery({ queryKey: ['admin', 'verification', id], queryFn: () => adminService.verificationDetail(id) })

export const useFraudDashboard = () => useStaff('fraud', null, adminService.fraudDashboard)
export const useFraudAlerts = (params: Query) => useStaff('fraudAlerts', params, () => adminService.fraudAlerts(params))

export const useAdminConfig = () => useStaff('config', null, adminService.config)
export const useBroadcasts = (params: Query) => useStaff('broadcasts', params, () => adminService.broadcasts(params))
export const useSpotlights = () => useStaff('spotlights', null, adminService.spotlights)
export const useAuditLog = (params: Query) => useStaff('audit', params, () => adminService.audit(params))

export const useAIOverview = (days: number) => useStaff('aiOverview', days, () => adminService.aiOverview(days))
export const useAITimeseries = (days: number) => useStaff('aiTimeseries', days, () => adminService.aiTimeseries(days))
export const useAILogs = (params: Query) => useStaff('aiLogs', params, () => adminService.aiLogs(params))
export const useAIFeatures = () => useStaff('aiFeatures', null, adminService.aiFeatures, { staleTime: 10 * 60_000 })
