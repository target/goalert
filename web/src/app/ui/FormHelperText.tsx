import React from 'react'
import { cx } from './util'

export interface FormHelperTextProps
  extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Renders the text in the error colour instead of the muted hint colour. */
  error?: boolean
  /** Renders the text in the warning colour. */
  filled?: boolean
  /** Accepted for MUI parity; the library has no variant axis. */
  variant?: 'filled' | 'outlined' | 'standard'
  margin?: 'dense' | 'none'
}

/**
 * The hint/error line under a form control.
 *
 * It is a `<p>`, so it has to be a direct child of a block container rather
 * than a sibling of an inline control.
 */
export default function FormHelperText(
  props: FormHelperTextProps,
): React.ReactElement {
  const {
    error,
    filled,
    variant: _variant,
    margin: _margin,
    className,
    children,
    ...rest
  } = props

  return (
    <p
      {...rest}
      className={cx(
        error ? 'ga-error' : 'ga-help',
        filled && 'text-warn',
        className,
      )}
    >
      {children}
    </p>
  )
}
