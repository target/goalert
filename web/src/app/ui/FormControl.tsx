import React from 'react'
import { cx } from './util'

export interface FormControlProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  /** Accepted for MUI parity; the layout is derived from `row` on `RadioGroup`. */
  disabled?: boolean
  error?: boolean
  required?: boolean
  /** Accepted for MUI parity; ignored. */
  variant?: 'filled' | 'outlined' | 'standard'
  /** Accepted for MUI parity; ignored. */
  margin?: 'dense' | 'none' | 'normal'
  /** Accepted for MUI parity; ignored. */
  fullWidth?: boolean
  /** Accepted for MUI parity; ignored. */
  component?: React.ElementType
}

/**
 * Groups a label, a control and its helper text into one column.
 *
 * MUI's `FormControl` is a context provider; the Tailwind version only needs to
 * be a container, because `RadioGroup` carries the radio state itself.
 */
export default function FormControl(
  props: FormControlProps,
): React.ReactElement {
  const {
    disabled,
    error,
    required: _required,
    variant: _variant,
    margin: _margin,
    fullWidth: _fullWidth,
    component: _component,
    className,
    children,
    ...rest
  } = props

  return (
    <div
      {...rest}
      className={cx(
        'flex flex-col gap-1',
        disabled && 'opacity-50',
        error && 'text-err',
        className,
      )}
    >
      {children}
    </div>
  )
}
