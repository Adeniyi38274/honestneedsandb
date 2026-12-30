import { Copy, Link2, Mail, MessageCircle, MessagesSquare, Send, Share2, type LucideIcon } from 'lucide-react'

const PATHS: Record<string, string> = {
  twitter:
    'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  facebook:
    'M13.5 21v-8.2h2.75l.41-3.2H13.5V7.56c0-.93.26-1.56 1.6-1.56h1.7V3.14A22.9 22.9 0 0 0 14.33 3c-2.45 0-4.13 1.5-4.13 4.24V9.6H7.43v3.2h2.77V21z',
  tiktok:
    'M16.6 3c.3 2.2 1.6 3.7 3.8 3.9v2.9c-1.3.1-2.5-.3-3.8-1.1v6.1c0 4-3 6.2-6 6.2-3.3 0-5.9-2.6-5.9-5.9 0-3.6 3-6.3 6.7-5.8v3.1c-1.9-.4-3.5.9-3.5 2.6 0 1.6 1.3 2.8 2.8 2.8 1.7 0 2.8-1.2 2.8-3.2V3z',
  linkedin:
    'M4.5 9h3.2v10.5H4.5zM6.1 4a1.85 1.85 0 1 1 0 3.7 1.85 1.85 0 0 1 0-3.7zM9.8 9h3v1.45c.5-.9 1.6-1.7 3.2-1.7 3.2 0 3.9 2 3.9 4.9v5.85h-3.2V14.3c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8v5.3H9.8z',
}
const LINES: Record<string, LucideIcon> = {
  whatsapp: MessageCircle,
  telegram: Send,
  reddit: MessagesSquare,
  email: Mail,
  copy: Copy,
  link: Link2,
  native: Share2,
}

/** A share target's icon, in the current text color. */
export default function SocialIcon({ name, size = 22 }: { name: string; size?: number }) {
  if (PATHS[name])
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d={PATHS[name]} />
      </svg>
    )
  if (name === 'instagram')
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" />
      </svg>
    )
  const Icon = LINES[name] || Share2
  return <Icon size={size} aria-hidden />
}
