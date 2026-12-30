'use client'

import { COMMUNITY_VIDEO } from '@/lib/siteVideos'
import s from './landing.module.css'

export default function StoryVideo() {
  return (
    <video
      className={s.storyVideo}
      src={COMMUNITY_VIDEO.src}
      poster={COMMUNITY_VIDEO.poster}
      controls
      playsInline
      preload="metadata"
      aria-label="Honest Need community video"
      onPlay={() => window.dispatchEvent(new Event('hn:duck-audio'))}
      onPause={() => window.dispatchEvent(new Event('hn:unduck-audio'))}
      onEnded={() => window.dispatchEvent(new Event('hn:unduck-audio'))}
    />
  )
}
