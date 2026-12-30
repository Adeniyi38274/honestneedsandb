import { normalizeImageUrl } from '@/utils/imageUtils'
import s from './studio.module.css'

/** A campaign's photo, or its first letter when it has none. */
export default function Photo({ src, title }: { src?: string; title: string }) {
  if (!src) return <span className={s.noPhoto}>{title.charAt(0).toUpperCase()}</span>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={normalizeImageUrl(src) || src} alt="" loading="lazy" />
}
