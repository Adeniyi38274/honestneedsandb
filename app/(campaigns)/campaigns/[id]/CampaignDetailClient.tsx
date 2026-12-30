'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Briefcase, Check, CloudOff, Flag, Gift, HandHeart, Rocket, SearchX } from 'lucide-react'
import { toast } from 'react-toastify'
import {
  useCampaign,
  useCampaignAnalytics,
  usePublishCampaign,
  useRecordShare,
  useRelatedCampaigns,
} from '@/api/hooks/useCampaigns'
import { useGetCampaignBoost } from '@/api/hooks/useBoosts'
import { useStartConversation } from '@/api/hooks/useMessaging'
import type { CampaignVideo as CampaignVideoData } from '@/api/services/campaignEngagementService'
import type { CampaignDetail } from '@/api/services/campaignService'
import { useAuthStore } from '@/store/authStore'
import StatePage from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import SocialIcon from '@/components/ui/SocialIcon'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { BoostModal } from '@/components/boost'
import { CampaignCard, CampaignPhoto } from '@/components/campaign/CampaignCard'
import { CampaignComments } from '@/components/campaign/CampaignComments'
import { CampaignMilestones } from '@/components/campaign/CampaignMilestones'
import { CampaignUpdates } from '@/components/campaign/CampaignUpdates'
import { CampaignVideo } from '@/components/campaign/CampaignVideo'
import { CreatorReliabilityBadge, type CreatorReliability } from '@/components/campaign/CreatorReliabilityBadge'
import { DonorFeed } from '@/components/campaign/DonorFeed'
import { FlyerDownload } from '@/components/campaign/FlyerDownload'
import { MiracleModeBadge } from '@/components/campaign/MiracleModeBadge'
import { PaymentDirectory } from '@/components/campaign/PaymentDirectory'
import { PrayerActivityFeed } from '@/components/campaign/PrayerActivityFeed'
import { PrayerMeter } from '@/components/campaign/PrayerMeter'
import { PrayerModal, type PrayerRules } from '@/components/campaign/PrayerModal'
import { QRCodeDisplay } from '@/components/campaign/QRCodeDisplay'
import { ReferralClickTracker } from '@/components/campaign/ReferralClickTracker'
import { ReportCampaign } from '@/components/campaign/ReportCampaign'
import { ShareInfoSection } from '@/components/campaign/ShareInfoSection'
import { ShareWizard } from '@/components/campaign/ShareWizard'
import { TransformationJourney, type JourneyEntry } from '@/components/campaign/TransformationJourney'
import UpgradeAnotherCampaignButton from '@/components/campaign/UpgradeAnotherCampaignButton'
import { ViralityCard } from '@/components/campaign/ViralityCard'
import { VolunteerOffers } from '@/components/creator/VolunteerOffers'
import { OfferHelpModal } from '@/components/donation/OfferHelpModal'
import { BoostButton } from '@/features/campaigns/boost/BoostButton'
import { SponsorUpgradeRequest } from '@/features/campaigns/upgrade/SponsorUpgradeRequest'
import { UpgradeToShareCard } from '@/features/campaigns/upgrade/UpgradeToShareCard'
import { MessageButton } from '@/features/messaging/components/MessageButton'
import {
  campaignMeters,
  campaignMoney,
  campaignPhoto,
  campaignPlace,
  count,
  dollars,
  needLabel,
} from '@/utils/campaignFigures'
import type { PaymentMethod } from '@/utils/paymentMethods'
import s from '@/components/campaign/detail.module.css'
import cards from '@/components/campaign/browse.module.css'

/** Fields the API sends that the shared type doesn't list yet. */
type Campaign = CampaignDetail & {
  category?: string
  average_donation?: number
  video?: CampaignVideoData
  transformation_journey?: JourneyEntry[]
  creator_reliability?: CreatorReliability
  miracle_mode?: { active?: boolean; reason?: string | null; expires_at?: string | null }
  prayer_config?: { enabled?: boolean; settings?: PrayerRules }
}

const CHANNELS = [
  ['facebook', 'Facebook'],
  ['whatsapp', 'WhatsApp'],
  ['twitter', 'X'],
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['email', 'Email'],
  ['copy', 'Copy link'],
  ['native', 'More'],
] as const
type Channel = (typeof CHANNELS)[number][0]
/** Channels the backend counts. Copying and the phone's own share sheet aren't one place. */
const COUNTED: Channel[] = ['facebook', 'twitter', 'email', 'whatsapp', 'instagram', 'tiktok']

type Section = { id: string; name: string }

/** Jumps between the parts of the page and marks the one being read. */
function SectionNav({ sections }: { sections: Section[] }) {
  const [now, setNow] = useState(sections[0]?.id)
  const ids = sections.map((x) => x.id).join()
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setNow(e.target.id)),
      { rootMargin: '-30% 0px -65% 0px' }
    )
    ids.split(',').forEach((id) => {
      const el = document.getElementById(id)
      if (el) seen.observe(el)
    })
    return () => seen.disconnect()
  }, [ids])
  return (
    <nav className={s.nav} aria-label="On this page">
      {sections.map((x) => (
        <a key={x.id} href={`#${x.id}`} aria-current={now === x.id ? 'true' : undefined}>
          {x.name}
        </a>
      ))}
    </nav>
  )
}

export default function CampaignDetailClient() {
  const params = useParams<{ id: string }>()
  const campaignId = String(params.id)
  const { data, isLoading, error, refetch, isFetching } = useCampaign(campaignId)

  if (data) return <Detail campaign={data as Campaign} campaignId={campaignId} />
  if (isLoading)
    return (
      <div className={s.page} aria-busy="true" aria-label="Loading campaign">
        <div className={`${s.wrap} ${s.top}`}>
          <div className={`${s.photo} ${s.blank}`} />
          <div className={s.head}>
            <div className={s.waiting} />
          </div>
        </div>
      </div>
    )

  const missing = (error as Error | null)?.message === 'Campaign not found'
  return missing || !error ? (
    <StatePage
      sign={<SearchX />}
      title="We can’t find this campaign"
      actions={
        <Button as="link" href="/campaigns">
          Browse campaigns
        </Button>
      }
    >
      <p>It may have ended or been taken down, or the link may be incomplete.</p>
    </StatePage>
  ) : (
    <StatePage
      sign={<CloudOff />}
      title="This campaign didn’t load"
      actions={
        <>
          <Button onClick={() => refetch()} isLoading={isFetching}>
            Try again
          </Button>
          <Button as="link" href="/campaigns" variant="outline">
            Browse campaigns
          </Button>
        </>
      }
    >
      <p>We couldn’t reach it just now. Nothing is wrong with the campaign itself.</p>
    </StatePage>
  )
}

function Detail({ campaign, campaignId }: { campaign: Campaign; campaignId: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuthStore()
  const isCreator = !!user && user.id === campaign.creator_id
  const isSharing = campaign.campaign_type === 'sharing'

  const [open, setOpen] = useState<'offer' | 'share' | 'pray' | 'boost' | 'report' | null>(null)
  const close = useCallback(() => setOpen(null), [])
  const [copied, setCopied] = useState(false)
  const [now] = useState(() => Date.now())

  // Creator-only requests stay off for visitors, who would only get a sign-in error.
  const { data: analytics } = useCampaignAnalytics(isCreator ? campaignId : undefined)
  const { data: campaignBoost } = useGetCampaignBoost(isCreator ? campaignId : null)
  const boost = campaignBoost?.has_active_boost ? campaignBoost.boost : null
  const { data: related = [] } = useRelatedCampaigns(campaignId, campaign.need_type || '', 3)
  const { mutate: recordShare } = useRecordShare()
  const { mutate: startConversation, isPending: startingConversation } = useStartConversation()

  // Coming back from the boost checkout. The backend publishes a paid campaign
  // itself; if that was missed, publish it from here so it isn't left hidden.
  const [paidBoost] = useState(() => searchParams?.get('boost_status') === 'success')
  const publishTried = useRef(false)
  const { mutate: publish } = usePublishCampaign()
  useEffect(() => {
    const status = searchParams?.get('boost_status')
    if (!status) return
    if (status === 'success') toast.success('Payment received. Your extra reach is switching on.')
    else if (status === 'cancelled') toast.info('Payment cancelled. Nothing was charged.')
    window.history.replaceState({}, document.title, `/campaigns/${campaignId}`)
  }, [searchParams, campaignId])
  useEffect(() => {
    if (!paidBoost || publishTried.current || !isCreator || campaign.status !== 'draft') return
    publishTried.current = true
    publish(campaignId, {
      onSuccess: () => {
        toast.success('Your campaign is now live')
      },
      onError: () => {
        toast.warn('Your payment arrived, but the campaign isn’t live yet. Open your dashboard and choose Activate, or contact support.')
      },
    })
  }, [paidBoost, isCreator, campaign.status, campaignId, publish])

  // The photo leans back as the story slides up over it.
  const photo = useRef<HTMLDivElement>(null)
  useScrollProgress(photo, (p) => photo.current?.style.setProperty('--p', p.toFixed(3)), {
    start: () => 68,
    end: () => 68,
    calm: 0,
  })

  /** Anyone can read a campaign; acting on one needs an account. They come back here after signing in. */
  const signedIn = (action: () => void, returnTo = `/campaigns/${campaignId}`) => {
    if (user) return action()
    localStorage.setItem('redirect_after_login', returnTo)
    toast.info('Log in to continue')
    router.push('/login')
  }
  const donatePath = `/campaigns/${campaignId}/donate`
  const donate = () => signedIn(() => router.push(donatePath), donatePath)
  const pray = () => signedIn(() => setOpen('pray'))
  const askSponsor = () =>
    signedIn(() =>
      startConversation(
        {
          recipient_id: campaign.creator_id,
          context_type: 'sponsor',
          campaign_id: campaignId,
          subject: `Inquiry about "${campaign.title}"`,
        },
        {
          onSuccess: ({ conversation }) => router.push(`/messages?c=${conversation.conversation_id}`),
          onError: () => {
            toast.error('Could not start the conversation. Please try again.')
          },
        }
      )
    )

  const share = async (channel: Channel) => {
    if (COUNTED.includes(channel)) recordShare({ campaignId, channel: channel as 'facebook' })
    const base = `${window.location.origin}/campaigns/${campaignId}`
    const url = `${base}?${new URLSearchParams({ utm_source: channel, utm_medium: 'share', utm_campaign: campaignId })}`
    const text = `Can you help with “${campaign.title}”?`
    const q = encodeURIComponent
    const copyLink = async (message: string) => {
      try {
        await navigator.clipboard.writeText(url)
        toast.success(message)
        return true
      } catch {
        toast.error('Copying didn’t work. You can copy the address from your browser.')
        return false
      }
    }
    if (channel === 'facebook') window.open(`https://www.facebook.com/sharer/sharer.php?u=${q(url)}`, '_blank', 'noopener')
    else if (channel === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${q(text)}&url=${q(url)}`, '_blank', 'noopener')
    else if (channel === 'whatsapp') window.open(`https://wa.me/?text=${q(`${text} ${url}`)}`, '_blank', 'noopener')
    else if (channel === 'email') window.open(`mailto:?subject=${q(campaign.title)}&body=${q(`${text}\n\n${url}`)}`, '_self')
    else if (channel === 'instagram') void copyLink('Link copied. Paste it into your Instagram story, post or bio.')
    else if (channel === 'tiktok') void copyLink('Link copied. Paste it into your TikTok caption or bio.')
    else if (channel === 'native' && typeof navigator.share === 'function')
      navigator.share({ title: campaign.title, text, url }).catch(() => {})
    else if (await copyLink('Link copied')) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const money = campaignMoney(campaign)
  const meters = campaignMeters(campaign)
  const supporters = campaign.total_donors || 0
  const daysLeft = campaign.end_date ? Math.max(0, Math.ceil((new Date(campaign.end_date).getTime() - now) / 86400000)) : null
  const creator = campaign.creator_name || 'the organizer'
  const need = needLabel(campaign.need_type || campaign.category)
  const place = campaignPlace(campaign)
  const story = campaign.full_description || campaign.description
  const reward = campaign.share_config?.amount_per_share ?? 0
  const takesMoney = campaign.status === 'active' && daysLeft !== 0
  const prayers = isSharing ? !!campaign.prayer_config?.enabled : campaign.prayer_config?.enabled !== false
  const payments = (campaign.payment_methods || []) as unknown as PaymentMethod[]
  const average = campaign.average_donation || (supporters > 0 ? money.raised / supporters : 0)

  const facts: [string, string][] = [
    ['Supporters', count(supporters)],
    isSharing ? ['Shares', count(campaign.share_count)] : ['Average gift', average > 0 ? dollars(Math.round(average / 100) * 100) : 'None yet'],
    ['Time left', campaign.status === 'completed' ? 'Ended' : campaign.status === 'paused' ? 'Paused' : daysLeft === null ? 'No end date' : daysLeft === 0 ? 'Ended' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`],
  ]
  const sections: Section[] = [
    { id: 'story', name: 'Story' },
    { id: 'updates', name: 'Updates' },
    { id: 'people', name: 'People' },
    ...(prayers ? [{ id: 'prayer', name: 'Prayer' }] : []),
    { id: 'spread', name: 'Share' },
  ]

  return (
    <div className={s.page}>
      <ReferralClickTracker campaignId={campaignId} />

      <div className={`${s.wrap} ${s.top}`}>
        <div className={s.photo} ref={photo} data-empty={!campaignPhoto(campaign) || undefined}>
          <div>
            <CampaignPhoto campaign={campaign} eager />
          </div>
        </div>

        <header className={s.head}>
          <p className={s.kicker}>
            <MiracleModeBadge miracleMode={campaign.miracle_mode} />
            <span>{[need, place].filter(Boolean).join(' · ')}</span>
          </p>
          <h1>{campaign.title}</h1>
          <p className={s.by}>
            {campaign.creator_name && <span>Organized by {creator}</span>}
            {campaign.creator_reliability && <CreatorReliabilityBadge reliability={campaign.creator_reliability} compact />}
          </p>
        </header>

        <aside className={s.panel} aria-label="Help this campaign">
          <div className={s.meters}>
            {meters.map((m, i) => (
              <div key={m.key} data-main={i === 0 || undefined} data-kind={m.key}>
                <p>
                  <strong>{m.now}</strong> {m.key === 'money' ? `raised of ${m.goal}` : `of ${m.goal} ${m.label}`}
                </p>
                <div
                  className={s.track}
                  role="progressbar"
                  aria-label={m.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(m.percent)}
                >
                  <i style={{ width: `${m.percent}%` }} />
                </div>
              </div>
            ))}
            {meters.length === 0 && (
              <div data-main>
                <p>
                  <strong>{money.raised > 0 ? dollars(money.raised) : 'Any amount helps'}</strong>
                  {money.raised > 0 && ' raised'}
                </p>
              </div>
            )}
          </div>
          <dl className={s.facts}>
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>

          {takesMoney ? (
            <div className={s.main}>
              {isSharing && !isCreator && (
                <Button variant="gold" size="xl" fullWidth icon={<Gift size={22} />} onClick={() => signedIn(() => setOpen('share'))}>
                  {reward > 0 ? `Share and earn ${dollars(reward)}` : 'Share to earn'}
                </Button>
              )}
              {!isCreator && (
                <Button variant={isSharing ? 'primary' : 'gold'} size="xl" fullWidth icon={<HandHeart size={22} />} onClick={donate}>
                  Donate
                </Button>
              )}
            </div>
          ) : (
            <p className={s.ended}>
              {campaign.status === 'draft'
                ? 'This campaign isn’t live yet.'
                : campaign.status === 'paused'
                  ? isCreator
                    ? 'Your campaign is paused, so it isn’t taking donations. You can start it again from your campaigns.'
                    : 'This campaign is paused for now, so it isn’t taking donations.'
                : 'This campaign has ended and isn’t taking donations.'}
            </p>
          )}
          {!isCreator && (
            <div className={s.also}>
              <Button variant="secondary" icon={<Briefcase size={19} />} onClick={() => signedIn(() => setOpen('offer'))}>
                Offer help
              </Button>
              {prayers && (
                <Button variant="secondary" onClick={pray}>
                  Send a prayer
                </Button>
              )}
            </div>
          )}
        </aside>

        <div className={s.content}>
          <SectionNav sections={sections} />

          {isCreator && (
            <section className={s.owner} aria-label="Your campaign tools">
              <h2>Your campaign</h2>
              <div className={s.boostRow}>
                <p>
                  <strong>{boost ? 'Your campaign is boosted' : 'Boost this campaign'}</strong>
                  {boost
                    ? `${boost.visibility_weight} times the visibility, with ${boost.days_remaining} days left.`
                    : 'Show it to more supporters, free or with a $20 boost.'}
                </p>
                <Button icon={<Rocket size={19} />} onClick={() => setOpen('boost')}>
                  {boost ? 'Manage boost' : 'Boost it'}
                </Button>
              </div>
              <ViralityCard campaignId={campaignId} />
              <UpgradeToShareCard campaignId={campaignId} />
              <VolunteerOffers campaignId={campaignId} expandedView />
            </section>
          )}

          <section id="story">
            <h2>The story</h2>
            <p className={`${s.prose} ${s.storyText}`}>{story || 'The organizer hasn’t added a description yet.'}</p>
            <CampaignVideo campaignId={campaignId} video={campaign.video} isCreator={isCreator} />
            <TransformationJourney journey={campaign.transformation_journey} />
            {!!campaign.tags?.length && (
              <ul className={s.tagList} aria-label="Topics">
                {campaign.tags.map((t) => (
                  <li key={t}>{needLabel(t)}</li>
                ))}
              </ul>
            )}
          </section>

          <section id="updates">
            <h2>Updates</h2>
            <CampaignUpdates campaignId={campaignId} isCreator={isCreator} />
            <CampaignMilestones campaignId={campaignId} isCreator={isCreator} />
          </section>

          <section id="people">
            <h2>People behind it</h2>
            <DonorFeed campaignId={campaignId} />
            <CampaignComments campaignId={campaignId} isCreator={isCreator} />
          </section>
        </div>
      </div>

      {prayers && (
        <section id="prayer" className={s.prayer}>
          <div className={s.wrap}>
            <div>
              <h2>Prayers for {campaign.creator_name || 'this campaign'}</h2>
              <PrayerMeter campaignId={campaignId} showBreakdown={false} />
              {!isCreator && (
                <Button variant="gold" size="lg" onClick={pray}>
                  Send a prayer
                </Button>
              )}
            </div>
            <div>
              <PrayerActivityFeed campaignId={campaignId} showDeleteButton={isCreator} />
            </div>
          </div>
        </section>
      )}

      <section id="spread" className={`${s.wrap} ${s.spread}`}>
        <h2>Help it reach someone who can give</h2>
        <div className={s.channels}>
          {CHANNELS.map(([id, name]) => (
            <button key={id} type="button" onClick={() => share(id)}>
              {id === 'copy' && copied ? <Check size={22} aria-hidden /> : <SocialIcon name={id} />}
              {id === 'copy' && copied ? 'Copied' : name}
            </button>
          ))}
        </div>
        {isSharing && <ShareInfoSection share_config={campaign.share_config} campaignId={campaignId} mine={isCreator} />}
        <div className={s.kit}>
          <QRCodeDisplay campaignId={campaignId} campaignTitle={campaign.title} />
          <FlyerDownload
            campaignId={campaignId}
            campaignTitle={campaign.title}
            campaignDescription={campaign.description || campaign.full_description}
            creatorName={campaign.creator_name}
            category={need}
          />
        </div>
      </section>

      <section className={s.more}>
        <div className={s.wrap}>
          {payments.length > 0 && (
            <div>
              <h2>Ways to give</h2>
              <p>Money goes straight to {creator}. Start with Donate so your gift is counted here.</p>
              <PaymentDirectory paymentMethods={payments} creatorName={creator} />
            </div>
          )}
          {!isCreator && (
            <div className={s.other}>
              <h2>Other ways to help</h2>
              <BoostButton campaignId={campaignId} source="campaign_page" />
              {campaign.creator_id && (
                <MessageButton
                  recipientId={campaign.creator_id}
                  recipientName={creator}
                  contextType="campaign"
                  campaignId={campaignId}
                  label={`Message ${creator}`}
                  size="md"
                  fullWidth
                />
              )}
              <Button variant="outline" size="lg" fullWidth isLoading={startingConversation} onClick={askSponsor}>
                Ask about sponsoring
              </Button>
              <UpgradeAnotherCampaignButton
                campaign={{
                  campaign_id: campaignId,
                  _id: campaign._id,
                  campaign_type: campaign.campaign_type,
                  creator_id: campaign.creator_id,
                }}
                viewerId={user?.id ?? null}
                isAuthenticated={!!user}
                variant="outline"
              />
              {/* Only shows for people who have given to or shared this campaign. */}
              <SponsorUpgradeRequest campaignId={campaignId} />
            </div>
          )}
        </div>
        <div className={`${s.wrap} ${s.small}`}>
          <p>
            {campaign.end_date
              ? `Ends ${new Date(campaign.end_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`
              : 'No end date'}
            {analytics?.lastUpdated &&
              `. Figures updated ${new Date(analytics.lastUpdated).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`}
          </p>
          {!isCreator && (
            <button type="button" className={s.link} onClick={() => signedIn(() => setOpen('report'))}>
              <Flag size={18} aria-hidden />
              Report this campaign
            </button>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className={`${s.wrap} ${s.related}`}>
          <h2>Similar needs</h2>
          <ul className={cards.grid}>
            {related.map((c) => (
              <li key={c.id || c._id}>
                <CampaignCard campaign={c} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Phones: the main action stays in thumb reach. */}
      {!isCreator && takesMoney && (
        <div className={s.actionBar} data-action-bar>
          {isSharing && (
            <Button variant="gold" size="lg" icon={<Gift size={20} />} onClick={() => signedIn(() => setOpen('share'))}>
              Share to earn
            </Button>
          )}
          <Button variant={isSharing ? 'primary' : 'gold'} size="lg" icon={<HandHeart size={20} />} onClick={donate}>
            Donate
          </Button>
          {!isSharing && (
            <Button variant="secondary" size="lg" icon={<SocialIcon name="native" />} onClick={() => share('native')}>
              Share
            </Button>
          )}
        </div>
      )}

      <OfferHelpModal isOpen={open === 'offer'} onClose={close} campaignId={campaignId} campaignTitle={campaign.title} />
      <ShareWizard
        isOpen={open === 'share'}
        onClose={close}
        campaignId={campaignId}
        campaignTitle={campaign.title}
        creator_name={campaign.creator_name}
        share_config={campaign.share_config}
      />
      <PrayerModal isOpen={open === 'pray'} onClose={close} campaignId={campaignId} rules={campaign.prayer_config?.settings} />
      <ReportCampaign isOpen={open === 'report'} onClose={close} campaignId={campaignId} />
      {isCreator && <BoostModal isOpen={open === 'boost'} onClose={close} campaignId={campaignId} campaignTitle={campaign.title} />}
    </div>
  )
}
