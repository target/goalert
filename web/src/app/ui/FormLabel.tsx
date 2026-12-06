import React from 'react'
import { cx } from './util'

export interface FormLabelProps
  extends Omit<
    React.LabelHTMLAttributes<HTMLLabelElement>,
    'color' | 'required'
  > {
  /** MUI adds a `*` after the text when the field is required. */
  required?: boolean
  /** Accepted for MUI parity; ignored. */
  disabled?: boolean
  color?: 'primary' | 'textSecondary' | 'error'
}

const COLOR_CLASSES: Record<string, string> = {
  primary: 'text-brand',
  textSecondary: 'text-ink-soft',
  error: 'text-err',
}

/**
 * A field label, as used by `TextField`, `Select` and friends.
 *
 * Renders a `<label>`, so `htmlFor` association and click-to-focus keep working;
 * call sites without an `id` just get a plain text block.
 */
export default function FormLabel(props: FormLabelProps): React.ReactElement {
  const { required, disabled, color, className, children, ...rest } = props

  return (
    <label
      {...rest}
      className={cx(
        'ga-label',
        // `ga-label` is block-level; an inline label (the ones nested in a
        // radio group's row) has to opt out of that.
        !rest.htmlFor && 'inline',
        color ? COLOR_CLASSES[color] : undefined,
        disabled && 'opacity-50',
        className,
      )}
    >
      {children}
      {required && (
        <span aria-hidden className='ml-0.5 text-err'>
          *
        </span>
      )}
    </label>
  )
}
