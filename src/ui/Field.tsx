import { useId, type HTMLInputTypeAttribute } from 'react'

type CommonProps = {
  label: string
  name: string
  value: string
  onChange(value: string): void
  /** Shown under the field and announced with it. */
  error?: string
  hint?: string
  required?: boolean
  maxLength?: number
  disabled?: boolean
}

type TextFieldProps = CommonProps & {
  type?: HTMLInputTypeAttribute
  autoComplete?: string
  inputMode?: 'text' | 'email' | 'url'
  autoCapitalize?: 'none' | 'sentences'
  spellCheck?: boolean
  className?: string
}

function describedBy(hintId: string, errorId: string, hint?: string, error?: string): string | undefined {
  const ids = [hint ? hintId : null, error ? errorId : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

export function TextField({ label, name, value, onChange, error, hint, type = 'text', className, ...rest }: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <div className={['field', error ? 'field-invalid' : null, className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>{label}</label>
      <input
        {...rest}
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hintId, errorId, hint, error)}
      />
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type TextAreaProps = CommonProps & { rows?: number }

/** A multi-line field. With `maxLength` it shows how much has been used. */
export function TextArea({ label, name, value, onChange, error, hint, rows = 4, maxLength, ...rest }: TextAreaProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <div className={['field', error ? 'field-invalid' : null].filter(Boolean).join(' ')}>
      <label htmlFor={id}>{label}</label>
      <textarea
        {...rest}
        id={id}
        name={name}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(hintId, errorId, hint, error)}
      />
      {maxLength !== undefined ? (
        <p className="field-count" aria-hidden="true">
          {value.length} / {maxLength}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
