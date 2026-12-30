'use client'

import React, { useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'react-toastify'
import { Button } from '@/components/ui/Button'
import { generateCampaignQRUrl, downloadQRCodePNG, downloadQRCodeSVG } from '@/lib/qrcode'
import s from './detail.module.css'

interface QRCodeDisplayProps {
  campaignId: string
  campaignTitle: string
  size?: number
}

/** A code that opens the campaign, ready to save or print. */
export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ campaignId, campaignTitle, size = 256 }) => {
  const box = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)
  const url = generateCampaignQRUrl(campaignId)

  const save = async (how: typeof downloadQRCodePNG) => {
    try {
      await how(box.current, campaignId)
    } catch {
      toast.error('The code didn’t download. Please try again.')
    }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={s.qr}>
      <div ref={box}>
        <QRCodeSVG value={url} size={size} level="H" marginSize={2} title={`Code for ${campaignTitle}`} />
      </div>
      <div className={s.form}>
        <p>Point a phone camera at this code to open the campaign.</p>
        <div className={s.row}>
          <Button size="sm" variant="secondary" onClick={() => save(downloadQRCodePNG)}>
            Save as image
          </Button>
          <Button size="sm" variant="secondary" onClick={() => save(downloadQRCodeSVG)}>
            Save as SVG
          </Button>
          <Button size="sm" variant="ghost" icon={copied ? <Check size={18} /> : <Copy size={18} />} onClick={copy}>
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default QRCodeDisplay
