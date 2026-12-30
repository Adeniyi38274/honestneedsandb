'use client'

import { BOOST_TIERS } from '@/utils/boostValidationSchemas'
import s from '@/components/campaign/detail.module.css'

interface BoostTierCardProps {
  tier: keyof typeof BOOST_TIERS
  isSelected?: boolean
  onSelect?: (tier: keyof typeof BOOST_TIERS) => void
  disabled?: boolean
}

/** One boost to choose from. */
export const BoostTierCard: React.FC<BoostTierCardProps> = ({ tier, isSelected = false, onSelect, disabled }) => {
  const t = BOOST_TIERS[tier]
  if (!t) return null
  return (
    <label className={s.tier} data-on={isSelected || undefined}>
      <input type="radio" name="boost-tier" checked={isSelected} disabled={disabled} onChange={() => onSelect?.(tier)} />
      <span>
        {t.name}
        <strong>{t.price ? `$${t.price}` : 'Free'}</strong>
      </span>
      <ul>
        {t.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
    </label>
  )
}

export default BoostTierCard
