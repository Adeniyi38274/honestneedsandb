import { apiClient } from '@/lib/api'

export interface CampaignUpdate {
  id: string
  campaignId: string
  creatorId: string
  title: string
  content: string
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export interface CreateUpdatePayload {
  title: string
  content: string
  imageUrl?: string
}

// The API's own names for these
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const read = (u: any): CampaignUpdate => ({
  id: String(u._id ?? u.id),
  campaignId: String(u.campaign_id),
  creatorId: String(u.creator_id ?? ''),
  title: u.title,
  content: u.content,
  imageUrl: u.media_urls?.[0],
  createdAt: u.created_at,
  updatedAt: u.updated_at,
})
const write = ({ imageUrl, ...rest }: Partial<CreateUpdatePayload>) => ({ ...rest, ...(imageUrl !== undefined && { media_urls: imageUrl ? [imageUrl] : [] }) })

/**
 * Campaign Update Service
 * Manages campaign progress updates and comments
 */

export const campaignUpdateService = {
  /**
   * Get all updates for a campaign
   */
  async getCampaignUpdates(campaignId: string): Promise<CampaignUpdate[]> {
    const response = await apiClient.get(`/campaigns/${campaignId}/updates`, { params: { limit: 50 } })
    return (response.data?.data?.updates ?? []).map(read)
  },

  /**
   * Get single update by ID
   */
  async getCampaignUpdate(campaignId: string, updateId: string): Promise<CampaignUpdate> {
    try {
      const response = await apiClient.get<{
        success: boolean
        message: string
        data: CampaignUpdate
      }>(`/campaigns/${campaignId}/updates/${updateId}`)
      return read(response.data.data)
    } catch (error) {
      console.error('Failed to fetch campaign update:', error)
      throw error
    }
  },

  /**
   * Create new campaign update
   */
  async createCampaignUpdate(
    campaignId: string,
    payload: CreateUpdatePayload
  ): Promise<CampaignUpdate> {
    try {
      const response = await apiClient.post<{
        success: boolean
        message: string
        data: CampaignUpdate
      }>(`/campaigns/${campaignId}/updates`, write(payload))
      return read(response.data.data)
    } catch (error) {
      console.error('Failed to create campaign update:', error)
      throw error
    }
  },

  /**
   * Update existing campaign update
   */
  async updateCampaignUpdate(
    campaignId: string,
    updateId: string,
    payload: Partial<CreateUpdatePayload>
  ): Promise<CampaignUpdate> {
    try {
      const response = await apiClient.patch<{
        success: boolean
        message: string
        data: CampaignUpdate
      }>(`/campaigns/${campaignId}/updates/${updateId}`, write(payload))
      return read(response.data.data)
    } catch (error) {
      console.error('Failed to update campaign update:', error)
      throw error
    }
  },

  /**
   * Delete campaign update
   */
  async deleteCampaignUpdate(campaignId: string, updateId: string): Promise<void> {
    try {
      await apiClient.delete(`/campaigns/${campaignId}/updates/${updateId}`)
    } catch (error) {
      console.error('Failed to delete campaign update:', error)
      throw error
    }
  },
}
