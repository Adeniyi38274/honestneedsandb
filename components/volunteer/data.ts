import { AlarmClock, Award, CalendarCheck, HandHeart, Medal, Siren, Star, Trophy, type LucideIcon } from 'lucide-react'
import { getApiErrorCode } from '@/lib/api'
import { useMyAssignments, useVolunteerDetail } from '@/api/hooks/useVolunteerProgram'
import { useAuthStore } from '@/store/authStore'
import type { AssignmentRef, AssignmentStatus, EngagementOpenTo, ExperienceLevel, RatePeriod, VolunteerEngagement, VolunteeringType } from '@/types/volunteer'
import type { OpportunityCategory, VolunteerOpportunity } from '@/types/business'

type Options<T extends string> = [T, string][]
export const TYPES: Options<VolunteeringType> = [
  ['community_support', 'Community support'],
  ['fundraising_help', 'Help with fundraising'],
  ['direct_assistance', 'Hands-on help'],
]
export const LEVELS: Options<ExperienceLevel> = [
  ['beginner', 'New to this'],
  ['intermediate', 'Some experience'],
  ['expert', 'Very experienced'],
]
export const OPEN_TO: Options<EngagementOpenTo> = [
  ['volunteer_only', 'Volunteering only'],
  ['both', 'Volunteering or paid work'],
  ['paid', 'Paid work only'],
]
export const PERIODS: Options<RatePeriod> = [
  ['hour', 'An hour'],
  ['day', 'A day'],
  ['project', 'A project'],
  ['month', 'A month'],
]
export const WORK: Record<OpportunityCategory, string> = {
  community_support: 'Community support',
  fundraising: 'Fundraising',
  event_staffing: 'Events',
  skilled_professional: 'Professional skills',
  mentorship: 'Mentoring',
  logistics: 'Driving and moving',
  administrative: 'Office work',
  other: 'Something else',
}
export const labelOf = <T extends string>(options: Options<T>, value?: T | null) => options.find(([v]) => v === value)?.[1] ?? ''

export const BADGES: Record<string, [name: string, how: string, icon: LucideIcon]> = {
  first_hour: ['First hour', '1 approved hour', AlarmClock],
  milestone_10_hours: ['10 hours', '10 approved hours', HandHeart],
  milestone_50_hours: ['50 hours', '50 approved hours', Medal],
  milestone_100_hours: ['100 hours', '100 approved hours', Trophy],
  proof_of_kindness: ['Proof of kindness', 'Showed what you did', HandHeart],
  kindness_champion: ['Kindness champion', 'Showed it 10 times', Award],
  top_rated: ['Top rated', 'Rated 4.5 or more, 5 times', Star],
  consistent_volunteer: ['Regular', '5 jobs finished', CalendarCheck],
  hope_responder: ['Hope Responder', 'Checked and approved', Siren],
  community_champion: ['Community champion', 'Reached Champion level', Trophy],
}
export const badge = (code: string) => BADGES[code] ?? ([code.replace(/_/g, ' '), '', Award] as [string, string, LucideIcon])

export const JOB: Record<AssignmentStatus, string> = {
  requested: 'Waiting for an answer',
  accepted: 'Accepted',
  in_progress: 'Under way',
  completed: 'Done',
  cancelled: 'Cancelled',
  rejected: 'Declined',
}
export const OPEN_JOBS: AssignmentStatus[] = ['requested', 'accepted', 'in_progress']

/** The API sends a campaign as an id, or as an object with its title. */
export const campaignRef = (c: string | AssignmentRef | null | undefined): { id?: string; title: string } => (c && typeof c === 'object' ? { id: c._id, title: c.title || 'A campaign' } : { id: (c as string) || undefined, title: 'A campaign' })

/** Today, or a day near it, where the person is. toISOString would give the day in London. */
export const localDay = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Dates without a time are stored as midnight UTC, so read them back the same way. */
export const dateOnly = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
export const list = (text: string, max: number) => text.split(',').map((x) => x.trim()).filter(Boolean).slice(0, max)
export const rate = (e?: VolunteerEngagement) => {
  if (!e || e.open_to === 'volunteer_only') return ''
  if (!e.expected_rate) return 'Rate to be agreed'
  let money = `${e.rate_currency || ''} ${e.expected_rate}`.trim()
  try {
    money = e.expected_rate.toLocaleString('en-US', { style: 'currency', currency: e.rate_currency || 'USD', maximumFractionDigits: e.expected_rate % 1 ? 2 : 0 })
  } catch {
    // Not a currency code the browser knows.
  }
  return `${money} ${labelOf(PERIODS, e.rate_period).toLowerCase() || 'an hour'}`
}
export const placeOf = (o: VolunteerOpportunity) => (o.is_remote ? 'From home' : [o.location?.city, o.location?.state].filter(Boolean).join(', ') || 'In person')
export const placesLeft = (o: Pick<VolunteerOpportunity, 'slots_available' | 'slots_filled'>) => Math.max(0, o.slots_available - o.slots_filled)
export const canJoin = (o: VolunteerOpportunity) => o.status === 'open' && placesLeft(o) > 0

export const noProfile = (error: unknown) => {
  const status = (error as { response?: { status?: number } })?.response?.status
  return getApiErrorCode(error) === 'NO_VOLUNTEER_PROFILE' || status === 404
}
/** The signed-in person's own volunteer profile, found through their list of jobs. */
export function useMyVolunteer() {
  const signedIn = useAuthStore((s) => s.isAuthenticated)
  const jobs = useMyAssignments(undefined, signedIn)
  const id = jobs.data?.volunteer_id ?? undefined
  const profile = useVolunteerDetail(id)
  return { id, jobs, profile, loading: jobs.isLoading || (!!id && profile.isLoading), failed: jobs.isError || profile.isError, retry: () => void (jobs.isError ? jobs.refetch() : profile.refetch()) }
}
