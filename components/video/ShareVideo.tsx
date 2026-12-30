'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy } from 'lucide-react'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { cents } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { newIdempotencyKey } from '@/services/campaignUpgradeService'
import { videoService, type Video } from '@/services/videoService'
import { useAuthStore } from '@/store/authStore'
import s from './video.module.css'

const q = encodeURIComponent
/** Instagram, TikTok and YouTube have no web page to post from, so the link is copied instead. */
const CHANNELS: { id: string; name: string; open?: (text: string, url: string) => string }[] = [
  { id: 'facebook', name: 'Facebook', open: (_, u) => `https://www.facebook.com/sharer/sharer.php?u=${q(u)}` },
  { id: 'twitter', name: 'X', open: (t, u) => `https://twitter.com/intent/tweet?text=${q(t)}&url=${q(u)}` },
  { id: 'linkedin', name: 'LinkedIn', open: (_, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(u)}` },
  { id: 'instagram', name: 'Instagram' },
  { id: 'tiktok', name: 'TikTok' },
]

export const useVideoOffer = () => useQuery({ queryKey: ['videos', 'offer'], queryFn: videoService.offer, staleTime: 300_000 })

/** Post the video somewhere, then send us the post so it can be checked for credit. */
export default function ShareVideo({ video, onClose }: { video: Video; onClose: () => void }) {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const qc = useQueryClient()
  const [channel, setChannel] = useState<string>()
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  // One key per attempt, so a lost reply can't claim the same post twice.
  const key = useRef(newIdempotencyKey())
  const url = `${window.location.origin}/videos/${video._id}`
  const offer = useVideoOffer()
  const chosen = CHANNELS.find((c) => c.id === channel)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      videoService.count(video._id, 'shared')
      toast.success('Link copied')
    } catch {
      toast.error('Your browser blocked copying. Select the link in the address bar instead.')
    }
  }
  const claim = useMutation({
    mutationFn: () => videoService.share(video._id, { platform: channel!, external_post_url: link.trim() }, key.current),
    onSuccess: (r) => {
      key.current = newIdempotencyKey()
      void qc.invalidateQueries({ queryKey: ['videos'] })
      if (r.verification_status === 'rejected') return setError(r.rejection_reason || 'We couldn’t accept that post.')
      toast.success(r.verification_status === 'verified' ? 'Your share was approved' : 'Thanks. We’ll check your post next.')
      onClose()
    },
    onError: (e) => setError(getApiErrorMessage(e, 'We couldn’t save your share. Try again.')),
  })
  const send = () => {
    if (!/^https?:\/\/\S+\.\S+/i.test(link.trim())) return setError('Paste the full web address of your post, starting with https://')
    setError('')
    claim.mutate()
  }

  return (
    <Modal isOpen onClose={onClose} title="Share this video">
      <div className={s.share}>
        <section>
          <h3>{offer.data?.open ? '1. Post it' : 'Where would you like to post it?'}</h3>
          <div className={s.channels}>
            {CHANNELS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={channel === c.id}
                onClick={() => {
                  setChannel(c.id)
                  if (!c.open) return void copy()
                  window.open(c.open(video.title, url), '_blank', 'noopener,noreferrer,width=640,height=640')
                  videoService.count(video._id, 'shared')
                }}
              >
                {c.name}
              </button>
            ))}
            <button type="button" onClick={copy}>
              <Copy size={17} aria-hidden style={{ verticalAlign: -3, marginRight: 7 }} />
              Copy link
            </button>
          </div>
          {chosen && !chosen.open && <p style={{ marginTop: 14 }}>The link is copied. Paste it into your {chosen.name} post.</p>}
        </section>
        {offer.data?.open && (
          <section>
            <h3>2. Ask for credit</h3>
            {!signedIn ? (
              <p>
                <Link className={a.link} style={{ color: '#0b5e3f' }} href={`/login?redirect=${q(`/videos/${video._id}`)}`}>
                  Log in
                </Link>{' '}
                first if you’d like credit for sharing.
              </p>
            ) : !chosen ? (
              <p style={{ color: '#4d5a52' }}>Choose where you’re posting it, then paste your post here. We check each one before adding {cents(offer.data.amount_cents)} of credit. You need a confirmed ID, and it has to be your main social account.</p>
            ) : (
              <form
                noValidate
                style={{ display: 'grid', gap: 16 }}
                onSubmit={(e) => {
                  e.preventDefault()
                  send()
                }}
              >
                <Field label={`Link to your ${chosen.name} post`} type="url" inputMode="url" placeholder="https://" value={link} error={error} hint="It needs to be public, so we can see it." onChange={(e) => setLink(e.target.value)} />
                <Button type="submit" size="lg" variant="gold" isLoading={claim.isPending}>
                  Send for checking
                </Button>
              </form>
            )}
          </section>
        )}
      </div>
    </Modal>
  )
}
