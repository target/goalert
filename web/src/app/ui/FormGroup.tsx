import React from 'react'
import { cx } from './util'

export interface FormGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  /** Lays the children out in a row instead of a column. */
  row?: boolean
  /** Accepted for MUI parity; ignored. */
  disabled?: boolean
}

/**
 * A flex box for laying out `FormControlLabel`s.
 *
 * `RadioGroup` renders one of these, so the two compose.
 */
export default function FormGroup(props: FormGroupProps): React.ReactElement {
  const { row, disabled: _disabled, className, children, ...rest } = props

  return (
    <div
      {...rest}
      role='group'
      className={cx(
        'flex flex-wrap items-center gap-x-1',
        row && 'gap-y-0',
        className,
      )}
    >
      {children}
    </div>
  )
}
