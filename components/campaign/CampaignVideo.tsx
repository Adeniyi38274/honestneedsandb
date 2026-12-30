'use client'

import React, { useState } from 'react'
import { useSetCampaignVideo, useRemoveCampaignVideo } from '@/api/hooks/useCampaignEngagement'
import { CampaignVideo as CampaignVideoData } from '@/api/services/campaignEngagementService'
import { Ask, type Question } from '@/components/ui/Ask'
import { Button } from '@/components/ui/Button'
import s from './detail.module.css'

interface CampaignVideoProps {
  campaignId: string
  video?: CampaignVideoData | null
  isCreator?: boolean
}

/** The campaign's video. Its creator can set, replace or remove it by link. */
export const CampaignVideo: React.FC<CampaignVideoProps> = ({ campaignId, video, isCreator = false }) => {
  const [asking, setAsking] = useState<Question | null>(null)
  const [editing, setEditing] = useState(false)
  const [url, setUrl] = useState('')
  const setVideo = useSetCampaignVideo(campaignId)
  const removeVideo = useRemoveCampaignVideo(campaignId)
  const hasVideo = !!video?.embed_url
  if (!hasVideo && !isCreator) return null

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim()) return
    setVideo.mutate(
      { url: url.trim() },
      {
        onSuccess: () => {
          setUrl('')
          setEditing(false)
        },
      }
    )
  }
  const isFile = video?.provider === 'cloudinary' || video?.provider === 'other'

  return (
    <div className={s.block}>
      <Ask q={asking} onClose={() => setAsking(null)} />
      {hasVideo && !editing && (
        <div className={s.video}>
          {isFile ? (
            <video src={video.embed_url} controls poster={video.thumbnail_url} />
          ) : (
            <iframe
              src={video?.embed_url}
              title="Campaign video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      )}
      {isCreator && (editing || !hasVideo) && (
        <form className={s.form} onSubmit={save}>
          <label>
            {hasVideo ? 'New video link' : 'Add a video'}
            <input
              type="url"
              placeholder="YouTube, Vimeo or video file link"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          <div className={s.row}>
            <Button type="submit" disabled={!url.trim()} isLoading={setVideo.isPending}>
              Save video
            </Button>
            {editing && (
              <Button type="button" variant="ghost" onClick={() => { setEditing(false); setUrl('') }}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      )}
      {isCreator && hasVideo && !editing && (
        <div className={s.row}>
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            Replace video
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={removeVideo.isPending}
            onClick={() => setAsking({ title: 'Remove this video?', action: 'Remove it', danger: true, run: async () => removeVideo.mutate() })}
          >
            Remove
          </Button>
        </div>
      )}
    </div>
  )
}

export default CampaignVideo
