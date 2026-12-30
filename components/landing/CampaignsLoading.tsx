'use client'

import { useEffect, useState } from 'react'
import s from './landing.module.css'

/** A deck that keeps dealing itself until the real campaigns arrive. */
export default function CampaignsLoading() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className={s.dealing} aria-busy="true">
      <div className={s.ghosts} aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className={s.ghost}>
            <div />
            <div>
              <i />
              <i />
              <i />
              <span>
                <b />
              </span>
              <em />
            </div>
          </div>
        ))}
      </div>
      <p role="status">{slow ? 'Still loading. This can take a few seconds.' : 'Loading campaigns'}</p>
    </div>
  )
}
