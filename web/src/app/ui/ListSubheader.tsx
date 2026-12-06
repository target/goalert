import React from 'react'
import { cx } from './util'

export interface ListSubheaderProps
  extends React.HTMLAttributes<HTMLLIElement> {
  /** Pinned to the top of a scrolling list. */
  sticky?: boolean
  inset?: boolean
  component?: React.ElementType
  disableGutters?: boolean
}

export default function ListSubheader(
  props: ListSubheaderProps,
): React.ReactElement {
  const {
    sticky,
    inset,
    component,
    disableGutters: _disableGutters,
    className,
    children,
    ...rest
  } = props

  const Component = component ?? 'li'

  return (
    <Component
      {...rest}
      className={cx(
        'ga-subhead',
        sticky && 'sticky top-0 z-10 bg-surface',
        inset && 'pl-12',
        className,
      )}
    >
      {children}
    </Component>
  )
}
