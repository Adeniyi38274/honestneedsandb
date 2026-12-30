'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import PhotoScreen from './PhotoScreen'
import s from './auth.module.css'

/** Every sign-in screen: the form, beside a folding screen of photos that opens as it is filled in. */
export default function AuthFrame({ open, corner, children }: { open: number; corner: ReactNode; children: ReactNode }) {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <Link href="/" aria-label="Honest Need home">
          <Image src="/landing/logo.webp" alt="" width={104} height={66} priority />
        </Link>
        <p>{corner}</p>
      </header>
      <div className={s.scene} aria-hidden="true">
        <PhotoScreen open={open} />
        <p className={s.slogan}>
          Help a neighbor. <span>Change a life.</span>
        </p>
      </div>
      <div className={s.form}>{children}</div>
    </div>
  )
}
