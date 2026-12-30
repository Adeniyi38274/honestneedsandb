'use client'

import { useState } from 'react'
import { toast } from 'react-toastify'
import { useCreateCheckoutSession } from '@/api/hooks/useBoosts'
import { Button } from '@/components/ui/Button'
import { BOOST_TIERS } from '@/utils/boostValidationSchemas'
import BoostTierCard from './BoostTierCard'
import s from '@/components/campaign/detail.module.css'

type Tier = keyof typeof BOOST_TIERS

interface BoostCheckoutProps {
  campaignId: string
  campaignTitle: string
  onSuccess?: (boostId: string) => void
  onCancel?: () => void
}

/** Choose a boost. Free starts at once; paid continues on Stripe and comes back to the campaign. */
export const BoostCheckout: React.FC<BoostCheckoutProps> = ({ campaignId, campaignTitle, onSuccess }) => {
  const [tier, setTier] = useState<Tier>('pro')
  const [leaving, setLeaving] = useState(false)
  const checkout = useCreateCheckoutSession()
  const paid = BOOST_TIERS[tier].price > 0

  const go = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const result = await checkout.mutateAsync({ campaign_id: campaignId, tier })
      if (paid && result.checkout_url) {
        setLeaving(true)
        window.location.assign(result.checkout_url)
      } else if (!paid && result.boost_id) {
        toast.success('Your free boost is on')
        onSuccess?.(result.boost_id)
      } else toast.error('The boost didn’t start. Please try again.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'The boost didn’t start. Please try again.')
    }
  }

  return (
    <form className={s.form} onSubmit={go}>
      <p>Show “{campaignTitle}” to more supporters.</p>
      <div className={s.tiers} role="radiogroup" aria-label="Choose a boost">
        {(Object.keys(BOOST_TIERS) as Tier[]).map((t) => (
          <BoostTierCard key={t} tier={t} isSelected={tier === t} onSelect={setTier} disabled={checkout.isPending} />
        ))}
      </div>
      <Button type="submit" size="lg" fullWidth variant={paid ? 'gold' : 'primary'} isLoading={checkout.isPending || leaving}>
        {paid ? `Continue to pay $${BOOST_TIERS[tier].price}` : 'Start free boost'}
      </Button>
    </form>
  )
}

export default BoostCheckout
