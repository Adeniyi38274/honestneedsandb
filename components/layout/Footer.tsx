import LandingFooter from '@/components/landing/LandingFooter'
import s from '@/components/landing/landing.module.css'

/** The landing page's footer, usable on any page. */
export default function Footer() {
  return (
    <div className={s.page}>
      <LandingFooter />
    </div>
  )
}
