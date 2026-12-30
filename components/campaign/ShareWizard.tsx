'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Copy } from 'lucide-react'
import { toast } from 'react-toastify'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import SocialIcon from '@/components/ui/SocialIcon'
import { useRecordShare } from '@/api/hooks/useCampaigns'
import { dollars } from '@/utils/campaignFigures'
import { minGift } from '@/utils/shareRewards'
import s from './detail.module.css'

const q = encodeURIComponent
type Place = {
  id: string
  name: string
  /** Opens the app with the post ready. Without it, people paste the link themselves. */
  open?: (text: string, url: string) => string
}
const PLACES: Place[] = [
  { id: 'facebook', name: 'Facebook', open: (_, u) => `https://www.facebook.com/sharer/sharer.php?u=${q(u)}` },
  { id: 'whatsapp', name: 'WhatsApp', open: (t, u) => `https://wa.me/?text=${q(`${t} ${u}`)}` },
  { id: 'twitter', name: 'X', open: (t, u) => `https://twitter.com/intent/tweet?text=${q(t)}&url=${q(u)}` },
  { id: 'instagram', name: 'Instagram' },
  { id: 'tiktok', name: 'TikTok' },
  { id: 'linkedin', name: 'LinkedIn', open: (_, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(u)}` },
  { id: 'telegram', name: 'Telegram', open: (t, u) => `https://t.me/share/url?url=${q(u)}&text=${q(t)}` },
  { id: 'reddit', name: 'Reddit', open: (t, u) => `https://reddit.com/submit?url=${q(u)}&title=${q(t)}` },
  { id: 'email', name: 'Email', open: (t, u) => `mailto:?subject=${q(t)}&body=${q(u)}` },
]
const COPY: Place = { id: 'link', name: 'Just the link' }

interface ShareWizardProps {
  isOpen: boolean
  onClose: () => void
  campaignId: string
  campaignTitle: string
  creator_name?: string
  share_config?: { amount_per_share?: number; share_channels?: string[]; platforms?: string[] }
}

function ShareSteps({ campaignId, campaignTitle, creator_name, share_config }: Omit<ShareWizardProps, 'isOpen' | 'onClose'>) {
  const record = useRecordShare()
  const [place, setPlace] = useState<Place | null>(null)
  const [code, setCode] = useState<string | null>(null) // one link per visit, reused for every app
  const [copied, setCopied] = useState(false)

  const allowed = share_config?.share_channels?.length ? share_config.share_channels : share_config?.platforms
  const chosen = PLACES.filter((p) => allowed?.includes(p.id))
  const places = [...(chosen.length ? chosen : PLACES), COPY]
  const reward = share_config?.amount_per_share ?? 0

  const makeLink = async (p: Place) => {
    try {
      const made = await record.mutateAsync({ campaignId, channel: p.id as 'facebook' })
      // The code arrives as "?ref=ABC123".
      const found = made?.referralCode?.replace(/^\??ref=/, '')
      if (found) setCode(found)
    } catch {
      // Shown below, with a way to try again.
    }
  }
  const pick = (p: Place) => {
    setPlace(p)
    setCopied(false)
    if (!code) void makeLink(p)
  }

  if (!place)
    return (
      <div className={s.form}>
        <p>
          You’ll get your own link.{' '}
          {reward > 0 ? `You earn ${dollars(reward)} each time someone new gives ${dollars(minGift(reward))} or more through it.` : 'It shows how many people you brought.'}
        </p>
        <div className={s.places}>
          {places.map((p) => (
            <button key={p.id} type="button" onClick={() => pick(p)}>
              <SocialIcon name={p.id} />
              {p.name}
            </button>
          ))}
        </div>
      </div>
    )

  const url = code ? `${window.location.origin}/campaigns/${campaignId}?ref=${code}` : ''
  const text = `Can you help with “${campaignTitle}”${creator_name ? ` by ${creator_name}` : ''}?`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast.error('Copying didn’t work. Select the link and copy it by hand.')
    }
  }

  return (
    <div className={s.form}>
      <button type="button" className={s.link} onClick={() => setPlace(null)}>
        <ArrowLeft size={18} aria-hidden /> Choose another place
      </button>
      {code ? (
        <>
          <label>
            Your link
            <input type="text" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
          </label>
          <div className={s.pairRow}>
            <Button type="button" size="lg" variant={place.open ? 'secondary' : 'primary'} icon={copied ? <Check size={20} /> : <Copy size={20} />} onClick={copy}>
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            {place.open && (
              <Button as="link" size="lg" href={place.open(text, url)} target="_blank" rel="noopener noreferrer">
                Open {place.name}
              </Button>
            )}
          </div>
          {!place.open && place.id !== 'link' && <p>Copy the link, then paste it into your {place.name} post, story or bio.</p>}
          {reward > 0 && (
            <p>
              The campaign’s creator pays you directly. Follow your rewards and ask to be paid in <Link href="/shares">your shares</Link>.
            </p>
          )}
        </>
      ) : record.isError || record.isSuccess ? (
        <>
          <p role="alert" className={s.error}>
            Your link couldn’t be made, so shares wouldn’t be counted yet.
          </p>
          <Button type="button" isLoading={record.isPending} onClick={() => makeLink(place)}>
            Try again
          </Button>
        </>
      ) : (
        <div className={s.waiting} aria-label="Making your link" />
      )}
    </div>
  )
}

/** Gives a sharer their own tracked link, then opens the app they want to post in. */
export function ShareWizard({ isOpen, onClose, ...rest }: ShareWizardProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Share to earn">
      <ShareSteps {...rest} />
    </Modal>
  )
}
