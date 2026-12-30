import s from './messages.module.css'

/** Someone's photo, or the first letters of their name. */
export default function Face({ name, src }: { name: string; src?: string | null }) {
  return (
    <span className={s.face} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" />
      ) : (
        name
          .split(/\s+/)
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
      )}
    </span>
  )
}
