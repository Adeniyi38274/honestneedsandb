/**
 * Sponsorship Tiers — Client-side Configuration
 * Mirror of backend config for UI rendering.
 * Keep in sync with src/config/sponsorshipTiers.js on the backend.
 */

export const SPONSORSHIP_TIERS = [
  {
    id: 'supporter',
    name: 'Supporter',
    price: 25,
    benefits: ['Name listed on Sponsor Wall', 'Thank-you email from James'],
  },
  {
    id: 'bronze',
    name: 'Bronze Sponsor',
    price: 50,
    benefits: ['All Supporter benefits', 'Social media shoutout'],
  },
  {
    id: 'silver',
    name: 'Silver Sponsor',
    price: 100,
    benefits: ['All Bronze benefits', 'Website mention', 'Dedicated social post'],
  },
  {
    id: 'gold',
    name: 'Gold Sponsor',
    price: 250,
    popular: true,
    benefits: ['All Silver benefits', 'Featured logo placement on Sponsor Wall'],
  },
  {
    id: 'platinum',
    name: 'Platinum Sponsor',
    price: 500,
    benefits: ['All Gold benefits', 'Featured in email campaign', 'Homepage placement (30 days)'],
  },
  {
    id: 'champion',
    name: 'Community Champion',
    price: 1000,
    benefits: ['All Platinum benefits', 'Video shoutout', 'Priority campaign listing'],
  },
  {
    id: 'growth_partner',
    name: 'Growth Partner',
    price: 2500,
    benefits: ['All Champion benefits', 'Featured campaign promotion for 60 days'],
  },
  {
    id: 'silver_sponsor_org',
    name: 'Silver Sponsorship',
    price: 5000,
    repayment: 6000,
    interestRate: 0.20,
    minMonthlyPayment: 500,
    partnershipYears: 1,
    benefits: [
      '1-Year Marketing Partnership',
      'Sponsor recognition across all campaigns',
      'Press mention',
      'Larger ad placement',
    ],
  },
  {
    id: 'gold_sponsor_org',
    name: 'Gold Sponsorship',
    price: 10000,
    repayment: 12000,
    interestRate: 0.20,
    minMonthlyPayment: 500,
    partnershipYears: 3,
    benefits: [
      '3-Year Marketing Partnership',
      'Expanded promotional opportunities',
      'Homepage banner placement',
      'VIP partnership call',
    ],
  },
  {
    id: 'platinum_national',
    name: 'Platinum / National Sponsor',
    price: 20000,
    repayment: 24000,
    interestRate: 0.20,
    minMonthlyPayment: 500,
    partnershipYears: 7,
    benefits: [
      '7-Year National Partnership',
      'Homepage banner (permanent)',
      'Press & media features',
      'Custom Enterprise terms',
    ],
  },
];

export function findTierById(tierId) {
  return SPONSORSHIP_TIERS.find((t) => t.id === tierId);
}

/**
 * Client-side fee calculation (mirrors backend feeEngine)
 */
export function calculateSponsorshipFees(grossAmount) {
  const platformFee = parseFloat((grossAmount * 0.20).toFixed(2));
  const netAmount = parseFloat((grossAmount - platformFee).toFixed(2));
  return { platformFee, netAmount };
}
