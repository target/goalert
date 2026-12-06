import React from 'react'
import { cx } from './util'

export interface ListItemTextProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  primary?: React.ReactNode
  secondary?: React.ReactNode
  inset?: boolean
  dense?: boolean
  /** Accepted for MUI parity; the children are rendered as-is either way. */
  disableTypography?: boolean
  primaryTypographyProps?: Record<string, unknown>
  secondaryTypographyProps?: Record<string, unknown>
}

/** Title + subtitle pair for a list row. */
export default function ListItemText(
  props: ListItemTextProps,
): React.ReactElement {
  const {
    primary,
    secondary,
    inset,
    dense,
    disableTypography: _disableTypography,
    primaryTypographyProps: _ptp,
    secondaryTypographyProps: _stp,
    className,
    children,
    ...rest
  } = props

  const primaryContent =
    primary !== undefined && primary !== null ? primary : children

  return (
    <span
      {...rest}
      className={cx('min-w-0 flex-1', inset && 'pl-8', className)}
    >
      {primaryContent !== undefined && primaryContent !== null && (
        <span
          className={cx(
            'block truncate text-ink',
            dense ? 'text-sm' : 'text-base',
          )}
        >
          {primaryContent}
        </span>
      )}
      {secondary !== undefined && secondary !== null && (
        <span className='block truncate text-sm text-ink-soft'>
          {secondary}
        </span>
      )}
    </span>
  )
}
