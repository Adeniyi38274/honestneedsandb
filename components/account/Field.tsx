'use client'

import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import s from './field.module.css'

interface Extras {
  label: string
  error?: string
  hint?: ReactNode
  /** Sits beside the label, such as a "Forgot password?" link. */
  aside?: ReactNode
}

/** Label, control and message, tied together for screen readers. */
function Shell({ id, label, error, hint, aside, children }: Extras & { id: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <div className={s.top}>
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-note`} className={s.error} role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <div id={`${id}-note`} className={s.hint}>
            {hint}
          </div>
        )
      )}
    </div>
  )
}

const described = (id: string, { error, hint }: Pick<Extras, 'error' | 'hint'>) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error || hint ? `${id}-note` : undefined,
})

type FieldProps = Extras & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & { lead?: ReactNode; trail?: ReactNode }

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, error, hint, aside, lead, trail, ...input }, ref) {
  const id = useId()
  return (
    <Shell {...{ id, label, error, hint, aside }}>
      <div className={s.box}>
        {lead && <span className={s.lead}>{lead}</span>}
        <input ref={ref} {...described(id, { error, hint })} {...input} />
        {trail && <span className={s.trail}>{trail}</span>}
      </div>
    </Shell>
  )
})

/** A password box people can check before sending, so nobody has to type it twice. */
export const PasswordField = forwardRef<HTMLInputElement, Omit<FieldProps, 'type' | 'trail'>>(function PasswordField(props, ref) {
  const [shown, setShown] = useState(false)
  return (
    <Field
      ref={ref}
      {...props}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      trail={
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'}>
          {shown ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      }
    />
  )
})

export const TextField = forwardRef<HTMLTextAreaElement, Extras & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>>(
  function TextField({ label, error, hint, aside, ...area }, ref) {
    const id = useId()
    return (
      <Shell {...{ id, label, error, hint, aside }}>
        <div className={s.box}>
          <textarea ref={ref} {...described(id, { error, hint })} {...area} />
        </div>
      </Shell>
    )
  }
)

export function SelectField({ label, hint, error, value, onChange, options, disabled }: Extras & { value: string; onChange: (value: string) => void; options: [value: string, label: string][]; disabled?: boolean }) {
  const id = useId()
  return (
    <Shell {...{ id, label, hint, error }}>
      <div className={s.box}>
        <select {...described(id, { hint, error })} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {options.map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      </div>
    </Shell>
  )
}

/** An on/off setting that saves as soon as it is flipped. */
export function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className={s.switch}>
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden />
    </label>
  )
}
