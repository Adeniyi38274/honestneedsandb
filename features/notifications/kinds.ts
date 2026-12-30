import { Award, BadgeCheck, Banknote, Bell, HandHeart, Heart, Megaphone, MessageSquare, MessagesSquare, Users, type LucideIcon } from 'lucide-react'
import type { NotificationType } from '@/types/messaging'

export type Kind = 'prayers' | 'donations' | 'campaigns' | 'messages' | 'earnings' | 'rewards' | 'volunteering' | 'community' | 'system'

const RULES: [RegExp, Kind][] = [
  [/pray/, 'prayers'],
  [/^donation|^sponsorship|^refund/, 'donations'],
  [/^goal|^milestone|^campaign|^comment/, 'campaigns'],
  [/^new_message/, 'messages'],
  [/^share_|^referral|^payout/, 'earnings'],
  [/^volunteer|^opportunity|^hope_responder/, 'volunteering'],
  [/^post_comment|^video/, 'community'],
  [/^giveaway|^badge|^level|^streak|^leaderboard/, 'rewards'],
]
export const kindOf = (type: NotificationType): Kind => RULES.find(([is]) => is.test(type))?.[1] ?? 'system'

const ICONS: Record<Kind, LucideIcon> = { prayers: HandHeart, donations: Heart, campaigns: Megaphone, messages: MessageSquare, earnings: Banknote, rewards: Award, volunteering: Users, community: MessagesSquare, system: Bell }
export const iconFor = (type: NotificationType): LucideIcon => (/approved|verified/.test(type) ? BadgeCheck : ICONS[kindOf(type)])
