'use client'

import { useRef } from 'react'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import Pic from './Pic'
import s from './business.module.css'

export interface Shop {
  name: string
  logo?: string
  photo?: string
}

function Front({ shop, look }: { shop: Shop; look: number }) {
  return (
    <div className={s.shop} data-look={look % 3}>
      <i />
      <i />
      <i />
      <i />
      <div className={s.front}>
        <div className={s.sign}>
          <Pic src={shop.logo} />
          <b>{shop.name || 'Your business'}</b>
        </div>
        <div className={s.glass}>
          <span>
            <Pic src={shop.photo}>
              <b>{(shop.name.trim()[0] ?? 'B').toUpperCase()}</b>
            </Pic>
          </span>
          <u />
        </div>
      </div>
      <div className={s.awning} />
    </div>
  )
}

/** One shop, or a street of three. The awnings wind out as the page scrolls. */
export default function Shopfront({ shops, look = 0 }: { shops: Shop[]; look?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.85, end: () => 0, calm: 0.45 })
  return (
    <div ref={ref} className={shops.length > 1 ? s.scene : `${s.scene} ${s.shopAlone}`} aria-hidden="true">
      <div className={shops.length > 1 ? s.street : undefined} style={shops.length > 1 ? undefined : { transformStyle: 'preserve-3d', transform: 'rotateX(-11deg) rotateY(calc(-38deg + var(--p) * 48deg))' }}>
        {shops.map((shop, i) => (
          <Front key={i} shop={shop} look={look + i} />
        ))}
      </div>
    </div>
  )
}
