import {
  Sparkles, ArrowUpCircle, HandHeart, TrendingUp, ShieldCheck, Rocket,
  Gift, MessageSquare, Globe, Siren, HeartHandshake, BadgeCheck,
  type LucideIcon,
} from 'lucide-react'

// The backend sends an icon NAME; the frontend owns the component mapping.
// A missing icon falls back to Sparkles rather than throwing.
const MAP: Record<string, LucideIcon> = {
  Sparkles,
  ArrowUpCircle,
  HandHeart,
  TrendingUp,
  ShieldCheck,
  Rocket,
  Gift,
  MessageSquare,
  Globe,
  Siren,
  HeartHandshake,
  BadgeCheck,
}

export function resolveIcon(name: string): LucideIcon {
  return MAP[name] || Sparkles
}

export const ACCENT_MAP: Record<string, string> = {
  red: '#B3261E',
  blue: '#0B5E3F',
  green: '#16794A',
  // Used as text on white and behind white text, so the deep gold.
  amber: '#7A5200',
  ink: '#15201A',
}
export function resolveAccent(name: string): string {
  return ACCENT_MAP[name] || ACCENT_MAP.red
}
