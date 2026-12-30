import Link from 'next/link'
import { Plus } from 'lucide-react'
import s from './landing.module.css'

// Answers follow the Terms and Refund Policy pages. Update them together.
const QUESTIONS = [
  { q: 'What can I ask for?', a: 'Financial support, volunteer help, customers for your business, or prayer.' },
  { q: 'Does Honest Need hold my money?', a: 'No. Donations go straight from the supporter to the campaign creator through PayPal, Venmo, Cash App, Zelle or Chime.' },
  { q: 'What does it cost?', a: 'Starting a campaign is free, and we take nothing from donations or share rewards. The $20 Standard campaign and boosts are optional.' },
  { q: 'Can I get a donation back?', a: 'Because the money never passes through us, we can’t reverse or refund it. Contact the campaign creator first if something went wrong.' },
  { q: 'How do share rewards get paid?', a: 'The creator sets the reward and the budget. When you request a payout, the creator pays you directly.' },
  { q: 'Can I help without giving money?', a: 'Yes. Share a campaign, volunteer your time, answer an urgent request, or send a prayer.' },
]

export default function Faq() {
  return (
    <div className={s.faq}>
      <div>
        <h2 className={s.h2}>Good questions, straight answers</h2>
        <p>
          Still unsure? <Link href="/contact">Contact us</Link> and a person will help.
        </p>
      </div>
      <div>
        {QUESTIONS.map((item, i) => (
          <details key={item.q} name="landing-faq" open={i === 0}>
            <summary>
              {item.q}
              <Plus size={24} aria-hidden />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
