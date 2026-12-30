import Image from 'next/image'
import Link from 'next/link'
import ExternalLinksBlock from '@/components/layout/ExternalLinksBlock'
import s from './landing.module.css'

const PLATFORM = [
  { label: 'Browse campaigns', href: '/campaigns' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Sponsorships', href: '/sponsorships' },
]
const LEGAL = [
  { label: 'Contact us', href: '/contact' },
  { label: 'Privacy policy', href: '/privacy-policy' },
  { label: 'Terms of service', href: '/terms' },
  { label: 'Refund policy', href: '/refund-policy' },
  { label: 'Cookie policy', href: '/cookie-policy' },
]

export default function LandingFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <p className={s.slogan}>See good. Do good. Together we win.</p>
        <div className={s.footerGrid}>
          <div>
            <Image src="/landing/logo.webp" alt="Honest Need" width={360} height={285} className={s.footerLogo} />
            <p>
              A community-first platform for neighbors who help neighbors. Post a need, share it, and connect with
              people who can help.
            </p>
          </div>
          {[PLATFORM, LEGAL].map((links, i) => (
            <nav key={i} aria-label={i ? 'Support and legal' : 'Platform'}>
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <ExternalLinksBlock />
        <p className={s.copyright}>
          © {new Date().getFullYear()} Honest Need. All rights reserved. Honest Need lists payment options; users
          transfer funds P2P.
        </p>
      </div>
    </footer>
  )
}
