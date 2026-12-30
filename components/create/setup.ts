import type { PlanKey } from '@/utils/plans'
import type { CampaignPrayerConfig } from '@/utils/prayerValidationSchemas'

/** Everything a person fills in to start a campaign. Amounts stay as typed text until they're sent. */
export interface PayWay {
  type: 'venmo' | 'paypal' | 'cashapp' | 'bank_transfer' | 'crypto' | 'other'
  username?: string
  email?: string
  cashtag?: string
  accountHolder?: string
  routingNumber?: string
  accountNumber?: string
  cryptoType?: string
  walletAddress?: string
  details?: string
}

export interface Setup {
  kind: '' | 'fundraising' | 'sharing'
  category: string
  title: string
  description: string
  location: string
  goal: string
  days: string
  budget: string
  perShare: string
  reach: string
  platforms: string[]
  consent: boolean
  ways: PayWay[]
  prayers: CampaignPrayerConfig
  plan: PlanKey
}

export const PRAYERS_OFF: CampaignPrayerConfig = {
  enabled: false,
  title: 'Pray with us',
  description: '',
  prayer_goal: 100,
  settings: {
    allow_text_prayers: true,
    allow_voice_prayers: true,
    allow_video_prayers: true,
    prayers_public: true,
    show_prayer_count: true,
    anonymous_prayers: true,
    require_approval: false,
  },
}

export const EMPTY: Setup = {
  kind: '',
  category: '',
  title: '',
  description: '',
  location: '',
  goal: '',
  days: '30',
  budget: '',
  perShare: '',
  reach: '',
  platforms: [],
  consent: false,
  ways: [],
  prayers: PRAYERS_OFF,
  plan: 'free',
}

export type StepKey = 'kind' | 'need' | 'story' | 'goal' | 'paid' | 'prayers' | 'plan' | 'review'
export type Problems = Record<string, string>

export const STEPS: { key: StepKey; short: string; title: string; lead: string }[] = [
  { key: 'kind', short: 'Start', title: 'What do you need?', lead: 'You can start with either. Both can take donations.' },
  { key: 'need', short: 'Need', title: 'What is it for?', lead: 'This is how people looking to help will find you.' },
  { key: 'story', short: 'Story', title: 'Tell your story', lead: 'Say what happened, what you need and what it will change.' },
  { key: 'goal', short: 'Goal', title: 'Set your goal', lead: 'Ask for what you need. You can raise it later.' },
  { key: 'paid', short: 'Getting paid', title: 'How should people pay you?', lead: 'Donations go straight to you, so Honest Need never holds your money.' },
  { key: 'prayers', short: 'Prayers', title: 'Would you like prayers too?', lead: 'Some people can’t give money but want to stand with you.' },
  { key: 'plan', short: 'Plan', title: 'Choose your plan', lead: 'Free has everything you need to raise money. Standard helps more people see it.' },
  { key: 'review', short: 'Check', title: 'Check it over', lead: 'This is what people will see.' },
]

/** Share-to-earn campaigns aren't filed under a need, so that step is skipped for them. */
export const stepsFor = (kind: Setup['kind']) => STEPS.filter((x) => x.key !== 'need' || kind !== 'sharing')

export const amount = (text: string) => {
  const n = Number(text.replace(/[$,\s]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export function wayProblem(w: PayWay): string | undefined {
  const digits = (v?: string) => (v ?? '').replace(/\D/g, '')
  switch (w.type) {
    case 'venmo':
      return w.username?.replace(/^@/, '').trim() ? undefined : 'Enter your Venmo username'
    case 'cashapp':
      return w.cashtag?.replace(/^\$/, '').trim() ? undefined : 'Enter your $cashtag'
    case 'paypal':
      return /^\S+@\S+\.\S+$/.test(w.email?.trim() ?? '') ? undefined : 'Enter the email on your PayPal account'
    case 'bank_transfer':
      if (digits(w.routingNumber).length !== 9) return 'A routing number has 9 digits'
      return digits(w.accountNumber).length >= 4 ? undefined : 'Enter your full account number'
    case 'crypto':
      if (!w.cryptoType) return 'Choose which coin'
      return (w.walletAddress?.trim().length ?? 0) >= 10 ? undefined : 'Enter your full wallet address'
    default:
      return (w.details?.trim().length ?? 0) >= 3 ? undefined : 'Tell people how to pay you'
  }
}

export const daysProblem = (text: string) => {
  const days = Number(text)
  return Number.isInteger(days) && days >= 7 && days <= 365 ? undefined : 'Choose between 7 and 365 days'
}

/** What still needs fixing on a step. Empty means it's ready. */
export function problems(step: StepKey, v: Setup): Problems {
  const p: Problems = {}
  if (step === 'kind' && !v.kind) p.kind = 'Choose one to carry on'
  if (step === 'need' && !v.category) p.category = 'Choose what it’s for'
  if (step === 'story') {
    if (v.title.trim().length < 5) p.title = 'Give it a title of at least 5 letters'
    if (v.description.trim().length < 20) p.description = 'Write a sentence or two about what you need'
  }
  if (step === 'goal') {
    const goal = amount(v.goal)
    if (v.kind === 'sharing') {
      const budget = amount(v.budget)
      const each = amount(v.perShare)
      if (budget < 10) p.budget = 'The smallest budget is $10'
      if (each < 0.1) p.perShare = 'The smallest reward is $0.10'
      else if (each > 100) p.perShare = 'The largest reward is $100'
      else if (budget >= 10 && each > budget) p.perShare = 'One reward can’t be more than the whole budget'
      if (v.platforms.length === 0) p.platforms = 'Choose at least one place to share'
      if (goal && goal < 5) p.goal = 'The smallest goal is $5. Leave it empty for no goal.'
      if (!v.consent) p.consent = 'Tick this to offer rewards'
    } else {
      if (goal < 5) p.goal = goal > 0 ? 'The smallest goal is $5' : 'Enter how much you need'
    }
    if (daysProblem(v.days)) p.days = daysProblem(v.days)!
    if (goal > 1_000_000) p.goal = 'The largest goal is $1,000,000'
  }
  if (step === 'paid') {
    const needed = v.kind === 'fundraising' || amount(v.goal) >= 5
    if (needed && v.ways.length === 0) p.ways = 'Choose at least one way for people to pay you'
    v.ways.forEach((w) => {
      const wrong = wayProblem(w)
      if (wrong) p[w.type] = wrong
    })
  }
  return p
}

/** Where the backend's own field names live in this form. */
export const SERVER_FIELDS: Record<string, [StepKey, string]> = {
  need_type: ['need', 'category'],
  category: ['need', 'category'],
  campaign_type: ['kind', 'kind'],
  title: ['story', 'title'],
  description: ['story', 'description'],
  location: ['story', 'location'],
  image: ['story', 'photo'],
  goals: ['goal', 'goal'],
  duration_days: ['goal', 'days'],
  budget: ['goal', 'budget'],
  reward_per_share: ['goal', 'perShare'],
  platforms: ['goal', 'platforms'],
  payout_consent: ['goal', 'consent'],
  payment_methods: ['paid', 'ways'],
  prayer_config: ['prayers', 'prayers'],
}

/** The shape campaignService.createCampaign expects. */
export const toRequest = (v: Setup) => ({
  title: v.title.trim(),
  description: v.description.trim(),
  category: v.category,
  location: v.location.trim(),
  campaignType: v.kind,
  days: Number(v.days),
  ...(v.kind === 'fundraising'
    ? { fundraisingData: { goalAmount: amount(v.goal), paymentMethods: v.ways } }
    : {
        sharingData: {
          budget: amount(v.budget),
          rewardPerShare: amount(v.perShare),
          platforms: v.platforms,
          fundraisingGoal: amount(v.goal) || undefined,
          reachTarget: Math.floor(amount(v.reach)) || undefined,
          paymentMethods: v.ways,
          payoutConsent: v.consent,
        },
      }),
  ...(v.prayers.enabled ? { prayerConfig: v.prayers } : {}),
})

// ── Drafts ──
// Kept in this browser only. Payment details are left out, since other people may use the same device.
const keyFor = (userId: string) => `hn-campaign-draft-${userId}`

export function saveDraft(userId: string, v: Setup) {
  try {
    if (!v.title.trim() && !v.description.trim()) return
    localStorage.setItem(keyFor(userId), JSON.stringify({ ...v, ways: [] }))
  } catch {
    // Private windows and full storage: carry on without a draft.
  }
}
export function readDraft(userId: string): Setup | null {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(userId)) || 'null')
    if (!saved || typeof saved.title !== 'string') return null
    return { ...EMPTY, ...saved, ways: [], prayers: { ...PRAYERS_OFF, ...saved.prayers, settings: { ...PRAYERS_OFF.settings, ...saved.prayers?.settings } } }
  } catch {
    return null
  }
}
export function clearDraft(userId: string) {
  try {
    localStorage.removeItem(keyFor(userId))
  } catch {
    // Nothing was stored.
  }
}
