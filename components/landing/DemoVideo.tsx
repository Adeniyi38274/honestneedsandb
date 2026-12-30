'use client'

import { useRef } from 'react'
import { Play, X } from 'lucide-react'
import { DEMO_VIDEO } from '@/lib/siteVideos'
import s from './landing.module.css'

// BackgroundMusicPlayer listens for these and lowers the music while a video plays.
const duck = () => window.dispatchEvent(new Event('hn:duck-audio'))
const unduck = () => window.dispatchEvent(new Event('hn:unduck-audio'))

export default function DemoVideo() {
  const dialog = useRef<HTMLDialogElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  const open = () => {
    dialog.current?.showModal()
    video.current?.play().catch(() => {})
  }
  const onClose = () => {
    video.current?.pause()
    unduck()
  }

  return (
    <>
      <button type="button" className={s.demoBtn} onClick={open}>
        <span>
          <Play size={16} fill="currentColor" aria-hidden />
        </span>
        Watch the demo
      </button>
      <dialog
        ref={dialog}
        className={s.dialog}
        aria-label="Honest Need demo video"
        onClose={onClose}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
      >
        <button type="button" className={s.dialogClose} aria-label="Close video" onClick={() => dialog.current?.close()}>
          <X size={22} />
        </button>
        <video ref={video} src={DEMO_VIDEO} controls playsInline preload="none" onPlay={duck} onPause={unduck} onEnded={unduck} />
      </dialog>
    </>
  )
}
