'use client'

import s from './landing.module.css'

export default function StoryVideo() {
  return (
    <video
      className={s.storyVideo}
      src="https://res.cloudinary.com/dctvil2gu/video/upload/v1779616053/modified-video_lotu6r.mp4"
      poster="/landing/park.webp"
      controls
      playsInline
      preload="none"
      aria-label="Honest Need community video"
      onPlay={() => window.dispatchEvent(new Event('hn:duck-audio'))}
      onPause={() => window.dispatchEvent(new Event('hn:unduck-audio'))}
      onEnded={() => window.dispatchEvent(new Event('hn:unduck-audio'))}
    />
  )
}
