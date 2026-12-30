import type { BusinessDocumentType, BusinessIndustry, BusinessProfile, GiveawayStatus, GiveawayType, OpportunityCategory, VerificationStatusValue, VolunteerApplication } from '@/types/business'

export const INDUSTRY: Record<BusinessIndustry, string> = {
  retail: 'Shops',
  food_beverage: 'Food and drink',
  technology: 'Technology',
  healthcare: 'Health care',
  finance: 'Money and finance',
  real_estate: 'Property',
  manufacturing: 'Making things',
  professional_services: 'Professional services',
  education: 'Education',
  nonprofit: 'Nonprofit',
  hospitality: 'Hotels and events',
  construction: 'Building and repair',
  transportation: 'Transport',
  media: 'Media',
  other: 'Other',
}
export const CHECKED: Record<VerificationStatusValue, [string, string]> = {
  unverified: ['Not checked yet', ''],
  pending: ['Being checked', 'wait'],
  verified: ['Verified', 'good'],
  rejected: ['Not approved', 'bad'],
}
export const PAPERS: Record<BusinessDocumentType, string> = {
  business_registration: 'Business registration',
  tax_certificate: 'Tax certificate',
  proof_of_address: 'Proof of address',
  incorporation_certificate: 'Incorporation certificate',
  other: 'Another document',
}
export const PRIZE: Record<GiveawayType, string> = { product: 'Something you’ll send', service: 'A service', voucher: 'A voucher', experience: 'An experience' }
export const RUN: Record<GiveawayStatus, [string, string]> = {
  draft: ['Draft', ''],
  active: ['Open', 'good'],
  drawing_complete: ['Winners picked', 'wait'],
  fulfilled: ['Finished', 'good'],
  cancelled: ['Cancelled', 'bad'],
}
export const APPLIED: Record<VolunteerApplication['status'], [string, string]> = {
  pending: ['Waiting for you', 'wait'],
  accepted: ['Said yes', 'good'],
  rejected: ['Turned down', 'bad'],
  withdrawn: ['Withdrawn', ''],
  completed: ['Finished', 'good'],
}
export const DEFAULT_WORK: OpportunityCategory = 'community_support'

export const placeOf = (b: Pick<BusinessProfile, 'location'>) => [b.location?.city, b.location?.state].filter(Boolean).join(', ')
export const shopHref = (b: Pick<BusinessProfile, 'id' | 'slug'>) => `/business/${b.slug || b.id}`

/** A web address people can follow. Adds https:// when it was left off, and drops anything that isn't a web page. */
export function webUrl(text?: string | null) {
  const typed = text?.trim()
  if (!typed) return ''
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`)
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : ''
  } catch {
    return ''
  }
}
/** Social names can be a full address or just @name. */
export const socialUrl = (site: 'facebook' | 'instagram' | 'linkedin' | 'twitter', text?: string | null) => {
  const typed = text?.trim() ?? ''
  if (!typed) return ''
  if (/^@?[\w.-]+$/.test(typed) && !/\.com/i.test(typed)) return `https://www.${site === 'twitter' ? 'x' : site}.com/${site === 'linkedin' ? 'in/' : ''}${typed.replace(/^@/, '')}`
  return webUrl(typed)
}
export const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
export const missing = (error: unknown) => [400, 404].includes((error as { response?: { status?: number } })?.response?.status ?? 0)
export const volunteerOf = (app: VolunteerApplication) => {
  const v = app.volunteer_id && typeof app.volunteer_id === 'object' ? app.volunteer_id : null
  return { id: v?._id, photo: v?.avatar_url, name: v?.display_name || v?.username || 'A volunteer' }
}
/** What a datetime-local box needs, in the person's own time. */
export const localTime = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
