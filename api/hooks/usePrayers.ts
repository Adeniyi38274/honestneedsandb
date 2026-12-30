import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { campaignService } from '@/api/services/campaignService'
import prayerService, { type NewPrayer } from '@/api/services/prayerService'
import { getApiErrorMessage } from '@/lib/api'
import type { CampaignPrayerConfig } from '@/utils/prayerValidationSchemas'

const keys = {
  all: ['prayers'] as const,
  metrics: (campaignId: string) => ['prayers', 'metrics', campaignId] as const,
}

export const usePrayerMetrics = (campaignId: string, enabled = true) =>
  useQuery({
    queryKey: keys.metrics(campaignId),
    queryFn: () => prayerService.getPrayerMetrics(campaignId),
    staleTime: 60_000,
    enabled: !!campaignId && enabled,
  })

export const useCampaignPrayers = (campaignId: string, page = 1, limit = 20) =>
  useQuery({
    queryKey: ['prayers', 'campaigns', campaignId, page, limit],
    queryFn: () => prayerService.getCampaignPrayers(campaignId, page, limit),
    staleTime: 60_000,
    placeholderData: (old) => old,
    enabled: !!campaignId,
  })

export const useMyPrayers = (page = 1, limit = 20) =>
  useQuery({
    queryKey: ['prayers', 'mine', page, limit],
    queryFn: () => prayerService.getMine(page, limit),
    placeholderData: (old) => old,
  })

export const useSubmitPrayer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ campaignId, data }: { campaignId: string; data: NewPrayer }) => prayerService.submitPrayer(campaignId, data),
    onSuccess: (sent) => {
      void client.invalidateQueries({ queryKey: keys.all })
      toast.success(sent.status === 'approved' ? 'Your prayer has been sent' : 'Your prayer has been sent. It will show once the organizer has read it.')
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Your prayer didn’t send. Try again.')),
  })
}

export const useReportPrayer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ prayerId, reason }: { prayerId: string; reason: string }) => prayerService.reportPrayer(prayerId, reason),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.all })
      toast.success('Thank you. The organizer will look at it.')
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Your report didn’t send. Try again.')),
  })
}

export const useDeletePrayer = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (prayerId: string) => prayerService.deletePrayer(prayerId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.all })
      toast.success('The prayer has been removed')
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.')),
  })
}

export const useUpdatePrayerSettings = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async ({ campaignId, settings }: { campaignId: string; settings: CampaignPrayerConfig }) => {
      const saved = (await campaignService.updateCampaign(campaignId, { prayer_config: settings })) as { prayer_config?: { enabled?: boolean } } | undefined
      // The API ignores fields it doesn't know, so check the change is really there before saying so.
      if (!!saved?.prayer_config?.enabled !== settings.enabled) throw new Error('Your prayer settings didn’t save. Please contact us and we’ll change them for you.')
    },
    onSuccess: (_, { campaignId }) => {
      void client.invalidateQueries({ queryKey: ['campaigns'] })
      void client.invalidateQueries({ queryKey: keys.metrics(campaignId) })
    },
  })
}
