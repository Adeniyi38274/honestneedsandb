'use client'

import React, { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'react-toastify'
import { Button } from '@/components/ui/Button'
import Tilt from '@/components/motion/Tilt'
import { downloadFlyerPDF, generateCampaignQRUrl } from '@/lib/qrcode'
import s from './detail.module.css'

interface FlyerDownloadProps {
  campaignId: string
  campaignTitle: string
  campaignDescription?: string
  creatorName?: string
  category?: string
}

/** The printed page. Plain colors and layout only, so the PDF maker can draw it. */
function Sheet({ campaignId, campaignTitle, campaignDescription, creatorName, category }: FlyerDownloadProps) {
  const text = (campaignDescription || '').replace(/\s+/g, ' ').trim()
  const url = generateCampaignQRUrl(campaignId)
  return (
    <div className={s.sheet}>
      <p>{[category, creatorName && `organized by ${creatorName}`].filter(Boolean).join(', ')}</p>
      <h4>{campaignTitle}</h4>
      {text && <p>{text.length > 220 ? `${text.slice(0, 217).replace(/[\s.,]*\s\S*$/, '')}…` : text}</p>}
      <div>
        <QRCodeSVG value={url} size={260} level="H" />
        <p>
          <strong>Scan to help</strong>
          <span>{url.replace(/^https?:\/\//, '')}</span>
        </p>
      </div>
      <footer>Honest Need</footer>
    </div>
  )
}

/** Makes a letter-size flyer to download or print. */
export const FlyerDownload: React.FC<FlyerDownloadProps> = (props) => {
  const page = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [making, setMaking] = useState<'pdf' | 'print' | null>(null)

  // The on-screen flyer is small and tilted, so output uses a full-size flat copy.
  const make = (how: 'pdf' | 'print') => {
    setBusy(true)
    setMaking(how)
    setTimeout(async () => {
      try {
        if (how === 'print') window.print()
        else await downloadFlyerPDF(page.current, props.campaignTitle)
      } catch {
        toast.error('The flyer didn’t download. Please try again.')
      } finally {
        setMaking(null)
        setBusy(false)
      }
    }, 120)
  }

  return (
    <div className={s.flyer}>
      <Tilt max={14}>
        <div aria-hidden>
          <Sheet {...props} />
        </div>
      </Tilt>
      <div className={s.form}>
        <p>A one-page flyer for shop windows, libraries and noticeboards.</p>
        <div className={s.row}>
          <Button size="sm" isLoading={busy && making === 'pdf'} disabled={busy} onClick={() => make('pdf')}>
            Download flyer
          </Button>
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => make('print')}>
            Print it
          </Button>
        </div>
      </div>
      {making &&
        createPortal(
          <div ref={page} className={s.printPage} data-print-page>
            <Sheet {...props} />
          </div>,
          document.body
        )}
    </div>
  )
}

export default FlyerDownload
