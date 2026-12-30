'use client'

import { useState, type ReactNode } from 'react'
import a from '@/components/account/account.module.css'
import s from './create.module.css'

/** A picked photo. Most computers can't show iPhone HEIC files, though they upload fine. */
export default function Preview({ src, name, children }: { src: string; name?: string; children?: ReactNode }) {
  const [broken, setBroken] = useState('')
  if (broken === src)
    return (
      <div>
        <p className={a.soft}>{name ? `${name} is ready. This browser can’t show it, but it will appear on your campaign.` : 'We couldn’t show your photo.'}</p>
        {children}
      </div>
    )
  return (
    <div className={s.photo}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Your campaign photo" onError={() => setBroken(src)} />
      {children}
    </div>
  )
}
