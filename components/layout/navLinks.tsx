import {
  ArrowUpCircle, Award, BadgeCheck, Banknote, BarChart3, Building2, ClipboardList, Clock, Compass, FileText, Film,
  Gift, Globe, HandHeart, Heart, HeartHandshake, Inbox, LayoutDashboard, LifeBuoy, Mail, Megaphone,
  MessageSquare, Rocket, Send, Settings, Share2, ShieldCheck, Siren,
  Sparkles, TrendingUp, Trophy, Users, Video, Wallet, type LucideIcon,
} from 'lucide-react'
import { homeRoute } from '@/lib/homeRoute'

export interface NavLink {
  label: string
  href: string
  icon: LucideIcon
  /** Names a live counter shown beside the label. */
  badge?: 'upgradeRequests' | 'whatsNew'
}
export interface NavGroup {
  title: string
  links: NavLink[]
}

const EXPLORE: NavGroup = {
  title: 'Explore',
  links: [
    { label: 'Browse campaigns', href: '/campaigns', icon: Compass },
    { label: 'Community', href: '/community', icon: MessageSquare },
    { label: 'Videos', href: '/videos', icon: Film },
    { label: 'Businesses', href: '/business', icon: Building2 },
    { label: 'Sponsorships', href: '/sponsorships', icon: HeartHandshake },
    { label: 'Impact', href: '/impact', icon: Globe },
    { label: "What's new", href: '/whats-new', icon: Sparkles, badge: 'whatsNew' },
  ],
}
const HELP: NavGroup = {
  title: 'Ways to help',
  links: [
    { label: 'Volunteer', href: '/opportunities', icon: HandHeart },
    { label: 'Hope Responders', href: '/hope-responders', icon: Siren },
    { label: 'Help a campaign grow', href: '/upgrade-requests', icon: ArrowUpCircle, badge: 'upgradeRequests' },
    { label: 'Sponsorship pool', href: '/sponsorship-pool', icon: Wallet },
    { label: 'Battle Buddies for Vets', href: 'https://battlebuddiesforvets.vercel.app/Veterans', icon: ShieldCheck },
  ],
}
const EARN: NavGroup = {
  title: 'Earn and win',
  links: [
    { label: 'My shares', href: '/shares', icon: Share2 },
    { label: 'Who shares most', href: '/shares/leaderboard', icon: Trophy },
    { label: 'Rewards', href: '/rewards', icon: Award },
    { label: 'Monthly draw', href: '/sweepstakes', icon: Gift },
    { label: 'Giveaways', href: '/giveaways', icon: Gift },
  ],
}
const ACTIVITY: NavGroup = {
  title: 'My activity',
  links: [
    { label: 'For you', href: '/discover', icon: Sparkles },
    { label: 'My donations', href: '/donations', icon: Heart },
    { label: 'Your giving', href: '/donor-analytics', icon: TrendingUp },
    { label: 'My prayers', href: '/prayers', icon: HandHeart },
    { label: 'Wallet', href: '/wallet', icon: Wallet },
    { label: 'My wins', href: '/giveaways/wins', icon: Award },
    { label: 'Messages', href: '/messages', icon: MessageSquare },
    { label: 'Payout methods', href: '/settings', icon: Settings },
    { label: 'Help and support', href: '/support', icon: LifeBuoy },
  ],
}
const CREATE: NavGroup = {
  title: 'My campaigns',
  links: [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'All my campaigns', href: '/dashboard/campaigns', icon: FileText },
    { label: 'Analytics', href: '/analytics', icon: BarChart3 },
    { label: 'Boosts', href: '/boosts', icon: Rocket },
    { label: 'Ask for an upgrade', href: '/upgrade-requests/new', icon: Megaphone },
    { label: 'Upload a video', href: '/videos/upload', icon: Video },
    { label: 'AI assistant', href: '/ai', icon: Sparkles },
    { label: 'Pay sharers', href: '/sharers-payouts', icon: Banknote },
  ],
}
const VOLUNTEERING: NavGroup = {
  title: 'Volunteering',
  links: [
    { label: 'Volunteer center', href: '/volunteers', icon: HeartHandshake },
    { label: 'My invitations', href: '/volunteers/invites', icon: Inbox },
    { label: 'My applications', href: '/opportunities/applied', icon: ClipboardList },
    { label: 'Find volunteers', href: '/volunteers/directory', icon: Users },
    { label: 'Sent invitations', href: '/volunteers/sent', icon: Send },
    { label: 'Log hours', href: '/volunteers/hours', icon: Clock },
    { label: 'Approve hours', href: '/volunteers/verify', icon: BadgeCheck },
    { label: 'Leaderboard', href: '/volunteers/leaderboard', icon: Trophy },
    { label: 'References', href: '/volunteers/references', icon: Mail },
  ],
}
const BUSINESS: NavGroup = {
  title: 'My business',
  links: [
    { label: 'Business dashboard', href: '/business/dashboard', icon: Building2 },
    { label: 'Business impact', href: '/business/impact', icon: BarChart3 },
    { label: 'Sponsor results', href: '/sponsorships/roi', icon: TrendingUp },
  ],
}
/** The staff pages have their own menu. */
const ADMIN: NavGroup = {
  title: 'Staff',
  links: [{ label: 'Staff pages', href: '/admin', icon: ShieldCheck }],
}

/** Every page a person can reach, grouped. The auth store calls supporters 'user'. */
export function navGroups(role: string | null): NavGroup[] {
  if (!role) return [EXPLORE, HELP, EARN]
  const own = role === 'creator' || role === 'admin' ? [CREATE, ACTIVITY] : [ACTIVITY]
  const all = [...own, EXPLORE, HELP, EARN, VOLUNTEERING, BUSINESS]
  return role === 'admin' ? [ADMIN, ...all] : all
}

/** The few links that sit in the desktop bar. */
export function primaryLinks(role: string | null): { label: string; href: string }[] {
  if (!role) {
    return [
      { label: 'Browse', href: '/campaigns' },
      { label: 'Community', href: '/community' },
      { label: 'Videos', href: '/videos' },
      { label: 'Volunteer', href: '/opportunities' },
    ]
  }
  const home = homeRoute(role)
  return [
    { label: home === '/dashboard' ? 'Dashboard' : 'For you', href: home },
    { label: 'Browse', href: '/campaigns' },
    { label: 'Community', href: '/community' },
    { label: 'My shares', href: '/shares' },
  ]
}

const ALL_HREFS = [ADMIN, CREATE, ACTIVITY, EXPLORE, HELP, EARN, VOLUNTEERING, BUSINESS].flatMap((g) => g.links.map((l) => l.href))

/** The most specific link wins, so /admin isn't lit while on /admin/users. */
export function isActiveLink(pathname: string, href: string): boolean {
  const matches = (h: string) => pathname === h || pathname.startsWith(h + '/')
  return matches(href) && !ALL_HREFS.some((h) => h.startsWith(href + '/') && matches(h))
}
