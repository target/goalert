import React from 'react'
import { cx } from './util'

export interface ListProps extends React.HTMLAttributes<HTMLUListElement> {
  dense?: boolean
  /** MUI's `subheader` prop; rendered as the first child. */
  subheader?: React.ReactNode
  component?: React.ElementType
  /** Accepted for parity; ignored, since rows draw their own borders. */
  disablePadding?: boolean
  disableGutters?: boolean
}

/**
 * A list container.
 *
 * Rows are divided by their own bottom border rather than `divide-y`, so a
 * row that is not a `<li>` (or one rendered inside another wrapper) still
 * divides correctly.
 */
export default function List(props: ListProps): React.ReactElement {
  const {
    dense,
    subheader,
    component,
    disablePadding: _disablePadding,
    disableGutters: _disableGutters,
    className,
    children,
    ...rest
  } = props

  const Component = component ?? 'ul'

  return (
    <Component
      {...rest}
      className={cx(
        'w-full',
        dense ? 'py-1' : 'py-1',
        !dense && 'text-sm',
        className,
      )}
    >
      {subheader}
      {children}
    </Component>
  )
}
