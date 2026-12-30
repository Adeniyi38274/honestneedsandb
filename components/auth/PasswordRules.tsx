import { Check } from 'lucide-react'
import { PASSWORD_RULES } from '@/utils/validationSchemas'
import s from './auth.module.css'

/** What a password needs, ticked off while typing. */
export default function PasswordRules({ password }: { password: string }) {
  return (
    <ul className={s.rules}>
      {PASSWORD_RULES.map(([label, test]) => {
        const met = test.test(password)
        return (
          <li key={label} data-met={met || undefined}>
            <i aria-hidden>{met && <Check size={14} strokeWidth={3.5} />}</i>
            {label}
            <span className="sr-only">{met ? ', done' : ', still needed'}</span>
          </li>
        )
      })}
    </ul>
  )
}
