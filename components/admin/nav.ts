import {
  ArrowUpCircle, BadgeCheck, Banknote, Building2, Coins, FileBarChart, Film, Gift, HandHeart, HeartHandshake, LayoutDashboard, LifeBuoy, LineChart,
  Mail, Megaphone, MessageSquareWarning, ScrollText, Settings, ShieldAlert, ShieldCheck, Siren, Sparkles, ToggleRight, Users, type LucideIcon,
} from 'lucide-react'
import { useAdminMe } from '@/api/hooks/useAdmin'
import type { DashboardOverview } from '@/api/services/adminService'

export interface AdminLink {
  label: string
  href: string
  icon: LucideIcon
  /** Hidden from staff without it. */
  needs: string
  /** How many are waiting. */
  count?: (d: DashboardOverview) => number
}

export const ADMIN_MENU: { title: string; links: AdminLink[] }[] = [
  { title: '', links: [{ label: 'What needs you', href: '/admin', icon: LayoutDashboard, needs: 'dashboard:view' }] },
  {
    title: 'People',
    links: [
      { label: 'Members', href: '/admin/users', icon: Users, needs: 'user:view', count: (d) => d.queues.open_reports },
      { label: 'ID checks', href: '/admin/verifications', icon: BadgeCheck, needs: 'verification:view', count: (d) => d.queues.pending_verifications },
      { label: 'Business checks', href: '/admin/business-verifications', icon: Building2, needs: 'verification:view', count: (d) => d.queues.business_checks },
      { label: 'Support', href: '/admin/support', icon: LifeBuoy, needs: 'support:view', count: (d) => d.queues.open_support },
      { label: 'Risk alerts', href: '/admin/fraud', icon: ShieldAlert, needs: 'fraud:view', count: (d) => d.queues.open_alerts },
    ],
  },
  {
    title: 'Content',
    links: [
      { label: 'Campaigns', href: '/admin/moderation', icon: ShieldCheck, needs: 'campaign_moderation:view', count: (d) => d.campaigns.pending_moderation },
      { label: 'Upgrades', href: '/admin/moderation/campaign-upgrades', icon: ArrowUpCircle, needs: 'campaign_moderation:view' },
      { label: 'Miracle Mode', href: '/admin/miracle', icon: Siren, needs: 'campaign_moderation:act' },
      { label: 'Comments', href: '/admin/content', icon: MessageSquareWarning, needs: 'content_moderation:view', count: (d) => d.queues.flagged_comments },
      { label: 'Prayers', href: '/admin/prayers', icon: HandHeart, needs: 'content_moderation:view' },
      { label: 'Videos', href: '/admin/videos', icon: Film, needs: 'content_moderation:view' },
    ],
  },
  {
    title: 'Money',
    links: [
      { label: 'Payments', href: '/admin/finance', icon: Banknote, needs: 'finance:view', count: (d) => d.queues.transactions_on_hold },
      { label: 'Money reports', href: '/admin/reports', icon: FileBarChart, needs: 'finance:reports' },
      { label: 'Sponsors', href: '/admin/sponsorships', icon: HeartHandshake, needs: 'finance:view' },
      { label: 'Sponsorship pool', href: '/admin/pool', icon: Coins, needs: 'finance:view' },
      { label: 'Monthly draw', href: '/admin/sweepstakes', icon: Gift, needs: 'finance:view' },
    ],
  },
  {
    title: 'Running the site',
    links: [
      { label: 'Analytics', href: '/admin/analytics', icon: LineChart, needs: 'analytics:view' },
      { label: 'Message everyone', href: '/admin/marketing', icon: Mail, needs: 'marketing:view' },
      { label: 'What’s new page', href: '/admin/whats-new', icon: Megaphone, needs: 'marketing:view' },
      { label: 'Settings', href: '/admin/config', icon: Settings, needs: 'config:view' },
      { label: 'Features', href: '/admin/feature-flags', icon: ToggleRight, needs: 'config:view' },
      { label: 'AI use', href: '/admin/ai', icon: Sparkles, needs: 'ai:view' },
      { label: 'Audit log', href: '/admin/audit', icon: ScrollText, needs: 'audit:view' },
    ],
  },
]
const ALL = ADMIN_MENU.flatMap((g) => g.links)

/** Matches the server's rule: '*' means everything. */
export const can = (permissions: string[] | undefined, needed?: string) => !needed || !!permissions?.some((p) => p === '*' || p === needed)

/** Says whether the person signed in may do something, so buttons that would be refused don't show. */
export const useMay = () => {
  const { data } = useAdminMe()
  return (needed: string) => can(data?.permissions, needed)
}

/** The most specific page wins, so Campaigns isn't lit while on Upgrades. */
export const currentLink = (path: string) =>
  ALL.filter((l) => path === l.href || (l.href !== '/admin' && path.startsWith(`${l.href}/`))).sort((x, y) => y.href.length - x.href.length)[0]
