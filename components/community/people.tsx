import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './community.module.css'

type Ref = string | { _id?: string; display_name?: string; username?: string; avatar_url?: string | null; profile_picture?: string | null; verified?: boolean } | null | undefined

/** The API sends people as an id, or as an object with some of their details. */
export function person(ref: Ref, fallback = 'A member'): { id: string | null; name: string; photo: string | null; verified: boolean } {
  if (!ref || typeof ref === 'string') return { id: (ref as string) || null, name: fallback, photo: null, verified: false }
  return { id: ref._id ?? null, name: ref.display_name || ref.username || fallback, photo: ref.avatar_url || ref.profile_picture || null, verified: !!ref.verified }
}

export function Face({ name, photo, small }: { name: string; photo?: string | null; small?: boolean }) {
  return (
    <span className={s.face} data-small={small || undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={normalizeImageUrl(photo) || photo} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
    </span>
  )
}
