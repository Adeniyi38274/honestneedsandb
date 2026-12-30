import Image from 'next/image'
import Link from 'next/link'
import PWAInstallButton from '@/components/PWAInstallButton'
import Campaigns from '@/components/landing/Campaigns'
import Closing from '@/components/landing/Closing'
import CommunityPosts from '@/components/landing/CommunityPosts'
import DemoVideo from '@/components/landing/DemoVideo'
import DonationMethods from '@/components/landing/DonationMethods'
import Faq from '@/components/landing/Faq'
import HeroOrbit from '@/components/landing/HeroOrbit'
import HowItWorks from '@/components/landing/HowItWorks'
import LandingFooter from '@/components/landing/LandingFooter'
import LandingHeader from '@/components/landing/LandingHeader'
import LiveStats from '@/components/landing/LiveStats'
import MoreWays from '@/components/landing/MoreWays'
import NeedTypes from '@/components/landing/NeedTypes'
import Plans from '@/components/landing/Plans'
import RewardCalculator from '@/components/landing/RewardCalculator'
import SafeGiving from '@/components/landing/SafeGiving'
import StoryVideo from '@/components/landing/StoryVideo'
import Tiers from '@/components/landing/Tiers'
import Ways from '@/components/landing/Ways'
import s from '@/components/landing/landing.module.css'

const DIRECT = [
  { title: 'Direct transfer', text: 'Money goes from you to them through payment apps you both trust.' },
  { title: 'No middleman', text: 'We only show the payment options. We never hold or touch your money.' },
  { title: 'Private by default', text: 'Your payment details stay with you. Share only what you choose.' },
]

const FEES = [
  ['Creating a campaign', 'Free'],
  ['Donations', 'No fee'],
  ['Standard campaign', '$20 for 30 days, optional'],
  ['Share-reward budgets', 'No fee'],
  ['Payment for extras', 'Stripe or PayPal'],
]

export default function Home() {
  return (
    <div className={s.page}>
      <LandingHeader />

      <section className={s.hero}>
        <div className={s.heroInner}>
          <div className={s.heroCopy}>
            <h1>
              Help a neighbor. <span>Change a life.</span>
            </h1>
            <p>
              Post a genuine need, share it with your network, and receive support directly from one person to
              another. No middlemen, and no hidden fees.
            </p>
            <div className={s.btnRow}>
              <Link href="/campaigns/new" className={`${s.btn} ${s.btnGold}`}>
                Start a campaign
              </Link>
              <Link href="/campaigns" className={`${s.btn} ${s.btnGhost}`}>
                Browse needs
              </Link>
            </div>
            <DemoVideo />
          </div>
          <HeroOrbit />
        </div>
        <LiveStats />
      </section>

      <section id="how-it-works" className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.h2}>Three steps from asking to being helped</h2>
          <HowItWorks />
        </div>
      </section>

      <section id="campaigns" className={`${s.section} ${s.paper}`}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <h2 className={s.h2}>Real people, real needs</h2>
            <p>Browse genuine campaigns from your community. Support one directly, or share it to earn rewards.</p>
          </div>
          <Campaigns />
          <div className={s.boost}>
            <h3 className={s.h3}>Give someone else a boost</h3>
            <Link href="/upgrade-requests">
              <strong>Upgrade a neighbor’s campaign</strong>
              <span>Sponsor an upgrade so a free campaign reaches more people.</span>
            </Link>
            <Link href="/shares">
              <strong>Share and earn</strong>
              <span>Verified shares can earn rewards from a creator’s budget.</span>
            </Link>
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.h2}>Find the need you care about most</h2>
          <NeedTypes />
        </div>
      </section>

      <section id="four-ways-help" className={s.waysSection}>
        <div className={s.wrap}>
          <h2 className={s.h2}>Four ways your community can help</h2>
        </div>
        <Ways />
      </section>

      <section id="more-ways" className={s.moreWays}>
        <div className={s.wrap}>
          <h2 className={s.h2}>When money isn’t what’s needed</h2>
          <MoreWays />
        </div>
      </section>

      <section id="money" className={`${s.section} ${s.green}`}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <h2 className={s.h2}>Money goes straight to them. We stay off the path.</h2>
            <p>Simple, direct and transparent. There are no hidden fees on donations.</p>
          </div>
          <div
            className={s.flow}
            role="img"
            aria-label="Money moves from you, through a payment app, to the recipient. Honest Need sits beside the path and only points the way."
          >
            <div className={s.plane}>
              <div className={s.lane} />
              {['You', 'Payment app', 'Them', 'Honest Need'].map((label, i) => (
                <div key={label} className={`${s.slab} ${s[`slab${i}`]}`}>
                  <span>{label}</span>
                  <i />
                  <b />
                </div>
              ))}
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={s.coin} style={{ animationDelay: `${i * -1.5}s` }} />
              ))}
            </div>
          </div>
          <div className={s.three}>
            {DIRECT.map((d) => (
              <div key={d.title}>
                <h3>{d.title}</h3>
                <p>{d.text}</p>
              </div>
            ))}
          </div>
          <p className={s.fine}>
            Honest Need is a payment directory: payments for optional extras are processed by Stripe, while donations go directly from supporter to recipient through
            PayPal, Venmo, Cash App, Zelle or Chime. We do not hold, process or have access to those funds.
          </p>
        </div>
      </section>

      <section id="give-safely" className={s.section}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <h2 className={s.h2}>Four things to check before you send</h2>
            <p>Payments go straight to the person, so we can’t reverse them. A quick look keeps your gift on course.</p>
          </div>
          <SafeGiving />
        </div>
      </section>

      <section id="share-rewards" className={`${s.section} ${s.gold}`}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <h2 className={s.h2}>Spread the word, earn together</h2>
            <p>
              Set a budget when you launch. Supporters share your campaign, and shares that lead to a donation earn
              from it. When the budget runs out, people can still share for free.
            </p>
          </div>
          <RewardCalculator />
        </div>
      </section>

      <section className={s.section}>
        <div className={`${s.wrap} ${s.video}`}>
          <Link href="/videos" className={s.videoStack} aria-label="Watch the video feed">
            <span />
            <span />
            <Image src="/landing/school.webp" alt="" width={1000} height={570} />
          </Link>
          <div>
            <h2 className={s.h2}>Upload one video. Earn up to $1 a share.</h2>
            <p>
              Record a short clip. We post it to the Honest Need channel and to your biggest connected platform.
              Verified shares earn up to $1.00, with a 12-hour cooldown that keeps it fair.
            </p>
            <div className={s.btnRow}>
              <Link href="/videos/upload" className={`${s.btn} ${s.btnGreen}`}>
                Upload a video
              </Link>
              <Link href="/videos" className={`${s.btn} ${s.btnLine}`}>
                Watch the feed
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={`${s.section} ${s.paper}`}>
        <div className={`${s.wrap} ${s.community}`}>
          <div>
            <h2 className={s.h2}>Real voices, real moments</h2>
            <p>Updates, wins and thank-yous from people on Honest Need. Cheer someone on, or share your own.</p>
            <CommunityPosts />
          </div>
          <StoryVideo />
        </div>
      </section>

      <section id="pricing" className={s.section}>
        <div className={s.wrap}>
          <h2 className={s.h2}>Free to start. No fees on donations.</h2>
          <Plans />
          <dl className={s.fees}>
            {FEES.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="become-sponsor" className={`${s.section} ${s.ink}`}>
        <div className={s.wrap}>
          <div className={s.intro}>
            <h2 className={s.h2}>Become a founding sponsor</h2>
            <p>
              Your business can do more than advertise. Founding partners get real visibility on our platform and
              across our social channels, while helping change lives.
            </p>
          </div>
          <Tiers />
          <Link href="/sponsorships" className={`${s.btn} ${s.btnGhost}`}>
            View all sponsorship tiers
          </Link>
        </div>
      </section>

      <section id="support-mission" className={s.section}>
        <div className={`${s.wrap} ${s.mission}`}>
          <div>
            <h2 className={s.h2}>Help us bless more communities</h2>
            <p>
              Gifts to our mission fund community giveaways, outreach videos that document real acts of kindness, and
              the platform behind them.
            </p>
            <p className={s.fine}>
              Honest Need is a for-profit platform. Donations to our mission support platform operations, outreach
              content, and community giveaways managed directly by Honest Need Inc.
            </p>
          </div>
          <DonationMethods />
        </div>
        <figure className={`${s.wrap} ${s.quote}`}>
          <blockquote>
            No amount is too small. A $5 gift today can become part of a $500 community blessing tomorrow.
          </blockquote>
          <figcaption>James Scott Bowser, founder of Honest Need</figcaption>
        </figure>
      </section>

      <section id="questions" className={`${s.section} ${s.paper}`}>
        <div className={s.wrap}>
          <Faq />
        </div>
      </section>

      <Closing />

      <LandingFooter />
      <PWAInstallButton />
    </div>
  )
}
