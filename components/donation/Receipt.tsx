import s from './donate.module.css'

export type ReceiptLine = [label: string, value: string, strong?: boolean]

/** A paper receipt that fills in as the gift takes shape. */
export default function Receipt({ title, by, lines, seal, className = '' }: {
  title: string
  by?: string
  lines: ReceiptLine[]
  /** Stamped across the corner once the gift is recorded. */
  seal?: string
  className?: string
}) {
  return (
    <div className={`${s.receipt} ${className}`}>
      <div>
        <p>
          <strong>{title}</strong>
          {by && <span>Organized by {by}</span>}
        </p>
        <dl>
          {lines.map(([label, value, strong]) => (
            <div key={label} data-strong={strong || undefined}>
              <dt>{label}</dt>
              <dd key={value}>{value}</dd>
            </div>
          ))}
        </dl>
        {seal && <b>{seal}</b>}
      </div>
    </div>
  )
}
