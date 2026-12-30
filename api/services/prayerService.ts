import { apiClient } from '@/lib/api'

export type PrayerKind = 'tap' | 'text' | 'voice' | 'video'

export interface PrayerMetrics {
  /** The organizer keeps the number to themselves. */
  hidden: boolean
  total_prayers: number
  prayers_today: number
  breakdown: Record<PrayerKind, number>
  /** Only sent to the organizer. */
  unique_supporters: number
  prayer_goal?: number
}

export interface Prayer {
  _id: string
  campaign_id: string
  campaign_title?: string | null
  supporter_name: string | null
  is_anonymous: boolean
  type: PrayerKind
  content?: string
  audio_url?: string
  video_url?: string
  video_thumbnail_url?: string
  status: 'submitted' | 'approved' | 'rejected' | 'flagged'
  /** Sent by the person looking at it. */
  mine: boolean
  created_at: string
  /** The rest is only sent to the organizer. */
  visibility?: 'public' | 'private' | 'creator_only'
  report_count?: number
  report_reasons?: string[]
  flag_reason?: string | null
}

export interface PrayerListResponse {
  prayers: Prayer[]
  total: number
  page: number
  totalPages: number
}

export interface PrayerModerationResponse {
  pending: Prayer[]
  flagged: Prayer[]
  reported: Prayer[]
  total: number
}

export interface NewPrayer {
  type: PrayerKind
  text_content?: string
  audio_file?: File
  video_file?: File
  is_anonymous: boolean
  supporter_name?: string
}

const quiet = { silentStatuses: [400, 403, 404, 409, 422, 429] }

const list = async (url: string, page: number, limit: number): Promise<PrayerListResponse> => {
  const { data } = await apiClient.get(url, { params: { offset: (page - 1) * limit, limit } })
  const total = data.pagination?.total ?? 0
  return { prayers: data.data ?? [], total, page, totalPages: Math.ceil(total / limit) }
}

const prayerService = {
  async getPrayerMetrics(campaignId: string): Promise<PrayerMetrics> {
    const { data } = await apiClient.get(`/campaigns/${campaignId}/prayers/metrics`)
    const m = data.data ?? {}
    return {
      hidden: !!m.count_hidden,
      total_prayers: m.total_prayers ?? 0,
      prayers_today: m.prayers_today ?? 0,
      breakdown: { tap: 0, text: 0, voice: 0, video: 0, ...m.breakdown },
      unique_supporters: m.unique_supporters ?? 0,
      prayer_goal: m.prayer_goal,
    }
  },

  getCampaignPrayers: (campaignId: string, page = 1, limit = 20) => list(`/campaigns/${campaignId}/prayers`, page, limit),

  /** Everything the person signed in has sent, from any device. */
  getMine: (page = 1, limit = 20) => list('/prayers/mine', page, limit),

  async submitPrayer(campaignId: string, prayer: NewPrayer): Promise<Prayer> {
    const form = new FormData()
    form.append('type', prayer.type)
    form.append('is_anonymous', String(prayer.is_anonymous))
    if (prayer.text_content) form.append('content', prayer.text_content)
    if (prayer.supporter_name) form.append('supporter_name', prayer.supporter_name)
    if (prayer.audio_file) form.append('audio_file', prayer.audio_file)
    if (prayer.video_file) form.append('video_file', prayer.video_file)
    const { data } = await apiClient.post(`/campaigns/${campaignId}/prayers`, form, {
      ...quiet,
      headers: { 'Content-Type': 'multipart/form-data' },
      // A video on a slow phone needs longer than an ordinary request.
      timeout: prayer.audio_file || prayer.video_file ? 180_000 : 30_000,
    })
    return data.data
  },

  async reportPrayer(prayerId: string, reason: string) {
    await apiClient.post(`/prayers/${prayerId}/report`, { reason }, quiet)
  },

  async deletePrayer(prayerId: string) {
    await apiClient.delete(`/prayers/${prayerId}`, quiet)
  },

  /** What needs the organizer. */
  async getCreatorModerationQueue(campaignId: string): Promise<PrayerModerationResponse> {
    const { data } = await apiClient.get(`/campaigns/${campaignId}/prayers/moderation-queue`)
    return data.data
  },

  async approvePrayer(prayerId: string): Promise<Prayer> {
    const { data } = await apiClient.put(`/prayers/${prayerId}/approve`, {}, quiet)
    return data.data
  },

  async rejectPrayer(prayerId: string, reason?: string): Promise<Prayer> {
    const { data } = await apiClient.put(`/prayers/${prayerId}/reject`, { reason }, quiet)
    return data.data
  },
}

export default prayerService
