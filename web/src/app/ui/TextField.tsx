import React from 'react'
import { cx } from './util'

export type TextFieldVariant = 'filled' | 'outlined'

export type TextFieldChangeEvent = React.ChangeEvent<
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
>

export interface TextFieldInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  startAdornment?: React.ReactNode
  endAdornment?: React.ReactNode
  /**
   * Anything else (`data-cy`, `role`, `aria-*`, …) is forwarded to the control.
   */
  [attr: string]: unknown
}

/**
 * What a `TextField`'s `onChange` accepts.
 *
 * Three handler shapes are in use across the app:
 *
 * - `(e: React.ChangeEvent<HTMLInputElement>) => void` — a handler written for
 *   one specific control;
 * - `(value: string) => void` — the plain value-taking callbacks;
 * - `(e) => …` with no annotation, which must keep its contextual type instead
 *   of falling back to implicit `any`.
 *
 * None of the obvious type-level compositions take all three. An overload *list*
 * picks the first matching signature at the call site, so the event-taking
 * handlers reject the string callers and the plain value handlers reject the
 * event callers. A generic parameter keeps the annotation cases working but
 * loses the contextual type. So: one bivariant signature over the *union* of
 * what the field may hand over — method syntax is what buys the bivariance,
 * and it is what lets a handler annotated `ChangeEvent<HTMLInputElement>` stay
 * assignable to a field that may render a `<textarea>` or `<select>`.
 *
 * Named `…EventHandler` because the event-taking shape dominates in practice;
 * the `string` member exists for the value-taking callers.
 *
 * The `this: unknown` receiver is what lets a *targeting* function (a plain
 * arrow) through: TS checks a targeting function's parameters bivariantly when
 * the source declares a `this` parameter, so `(value: string) => void` and
 * `(value: SetStateAction<string>) => void` (a `useState` setter) both fit
 * alongside the event-taking handlers. The parameter is optional so callers
 * that ignore it (`onChange={() => refetch()}`) still type-check, and the
 * `any` return lets a caller return its own value (`.then(...)` chains, etc.).
 */
export interface TextFieldEventHandler {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (this: unknown, eventOrValue?: any): any
}

/**
 * The parameter a `TextField` `onChange` handler is called with.
 *
 * `TextFieldEventHandler` accepts either shape, so a handler written against
 * it must cover both; `target` is what most callers actually read. The
 * component only ever calls `onChange` with the event.
 */
export type TextFieldEventParam = TextFieldChangeEvent | string

/** Narrows a `TextFieldEventParam` to the event. */
export const isTextFieldEvent = (
  arg: TextFieldEventParam,
): arg is TextFieldChangeEvent => typeof arg !== 'string'

/**
 * The event a `TextField`'s `onChange` handler receives.
 *
 * `TextFieldEventParam` is the *declared* parameter type (event or plain
 * value); this is what is actually passed, so handlers that only read
 * `event.target` should annotate with this rather than casting.
 */
export type TextFieldChangeEventOnly = TextFieldChangeEvent

export interface TextFieldProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'onChange' | 'prefix' | 'size' | 'ref'
  > {
  label?: React.ReactNode
  helperText?: React.ReactNode
  /** `true` styles the field as invalid; a string renders as the message. */
  error?: boolean | string
  required?: boolean
  multiline?: boolean
  rows?: number
  type?: string
  value?: string | number | readonly string[]
  /**
   * Accepts a React change event over whichever control this field renders
   * (`<input>`, `<textarea>` or `<select>`), or the plain new value.
   */
  onChange?: TextFieldEventHandler
  /** Convenience: fired with the new string value instead of an event. */
  onChangeValue?: (value: string) => void
  placeholder?: string
  autoFocus?: boolean
  fullWidth?: boolean
  inputProps?: TextFieldInputProps
  InputProps?: TextFieldInputProps
  /** MUI-parity alias for `inputProps`; merged with it. */
  SelectProps?: TextFieldInputProps
  startAdornment?: React.ReactNode
  endAdornment?: React.ReactNode
  inputRef?: React.Ref<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >
  select?: boolean
  variant?: TextFieldVariant
  /** Accepted for MUI parity; ignored. */
  margin?: 'none' | 'dense' | 'normal'
  /** Accepted for MUI parity; ignored. */
  InputLabelProps?: Record<string, unknown>
  /**
   * MUI-parity `size`: a number is MUI's `inputProps.size` (the character
   * hint) and is ignored, while `'small'` shrinks the control's padding and
   * text so a dense toolbar row stays compact.
   */
  size?: number | 'small' | 'medium'
  /**
   * Accepted for MUI parity. The control element is picked from `select` /
   * `multiline` instead.
   */
  component?: React.ElementType
  defaultValue?: string | number
  min?: string | number
  max?: string | number
  step?: string | number
  accept?: string
  inputMode?:
    | 'none'
    | 'text'
    | 'decimal'
    | 'numeric'
    | 'tel'
    | 'search'
    | 'email'
    | 'url'
  pattern?: string
  autoComplete?: string
}

/**
 * One component that replaces MUI's `TextField`, `FormControl`,
 * `InputLabel`, `FormHelperText` and `Select`.
 *
 * Native elements only, so it works on mobile without a portal.
 */
export default function TextField(props: TextFieldProps): React.ReactElement {
  const {
    label,
    helperText,
    error,
    disabled,
    required,
    multiline,
    rows,
    type = 'text',
    value,
    onChange,
    onChangeValue,
    placeholder,
    autoFocus,
    fullWidth = true,
    inputProps,
    InputProps,
    SelectProps,
    startAdornment,
    endAdornment,
    inputRef,
    select,
    variant: _variant,
    margin: _margin,
    InputLabelProps: _inputLabelProps,
    size,
    component: _component,
    defaultValue,
    id,
    name,
    className,
    children,
    ...rest
  } = props

  const generated = React.useId()
  const fieldId = id ?? name ?? generated

  // `InputProps` and `inputProps` are both in use (MUI spelled it the first
  // way, everything newer the second); `SelectProps` folds in the same way.
  const merged = { ...InputProps, ...SelectProps, ...inputProps }
  const {
    startAdornment: startAdornmentProps,
    endAdornment: endAdornmentProps,
    ...controlProps
  } = merged
  const resolvedStart = startAdornment ?? startAdornmentProps
  const resolvedEnd = endAdornment ?? endAdornmentProps

  // Spread onto the control after its element-specific props. `controlProps`
  // carries the caller's `InputProps`, whose event handlers are typed for an
  // `<input>`.
  const forwarded = controlProps as Record<string, unknown>

  const errorText = typeof error === 'string' ? error : undefined
  const hasError = Boolean(error) || errorText !== undefined
  const hasAdornment = Boolean(resolvedStart || resolvedEnd)

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ): void => {
    // `TextFieldEventHandler` is bivariant over the *union* of the event and the
    // plain value, so a caller may have written `(e) => e.target.value` or
    // `(value) => setValue(value)`. Both shapes are handed the real event, and
    // each caller narrows with `isTextFieldEvent` (or reads `target`) as needed.
    const handler = onChange as TextFieldEventHandler | undefined
    handler?.(event as unknown as TextFieldEventParam)
    onChangeValue?.(event.target.value)
  }

  const controlClasses = (extra?: string): string =>
    cx(
      'ga-input',
      hasError && 'border-err',
      fullWidth ? '' : 'w-auto',
      size === 'small' ? 'py-1 text-sm' : undefined,
      extra,
      className,
    )

  const common = {
    id: fieldId,
    name,
    disabled,
    required,
    autoFocus,
    placeholder,
    onChange: handleChange,
  }

  let control: React.ReactElement
  if (select) {
    control = (
      <select
        {...common}
        value={value as string | number | readonly string[] | undefined}
        defaultValue={defaultValue as string | undefined}
        ref={inputRef as React.Ref<HTMLSelectElement>}
        className={controlClasses('appearance-none pr-8')}
        {...(forwarded as React.SelectHTMLAttributes<HTMLSelectElement>)}
      >
        {children}
      </select>
    )
  } else if (multiline) {
    control = (
      <textarea
        {...common}
        rows={rows ?? 3}
        value={value as string | number | readonly string[] | undefined}
        defaultValue={defaultValue as string | undefined}
        ref={inputRef as React.Ref<HTMLTextAreaElement>}
        className={controlClasses('min-h-24 resize-y')}
        {...(forwarded as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
      />
    )
  } else {
    control = (
      <input
        {...common}
        {...(rest as React.InputHTMLAttributes<HTMLInputElement>)}
        type={type}
        value={value as string | number | readonly string[] | undefined}
        defaultValue={defaultValue as string | undefined}
        ref={inputRef as React.Ref<HTMLInputElement>}
        className={controlClasses()}
        {...(forwarded as React.InputHTMLAttributes<HTMLInputElement>)}
      />
    )
  }

  return (
    <span className={cx('block', fullWidth ? 'w-full' : 'inline-block')}>
      {label !== undefined && label !== null && label !== false && (
        <label className='ga-label' htmlFor={fieldId}>
          {label}
          {required && <span className='text-err'> *</span>}
        </label>
      )}

      {hasAdornment ? (
        <span className='relative block'>
          {resolvedStart && (
            <span className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-faint'>
              {resolvedStart}
            </span>
          )}
          {control}
          {resolvedEnd && (
            <span className='absolute inset-y-0 right-0 flex items-center pr-3 text-ink-faint'>
              {resolvedEnd}
            </span>
          )}
        </span>
      ) : (
        control
      )}

      {errorText !== undefined && <p className='ga-error'>{errorText}</p>}
      {errorText === undefined && helperText !== undefined && (
        <p className={hasError ? 'ga-error' : 'ga-help'}>{helperText}</p>
      )}
    </span>
  )
}
