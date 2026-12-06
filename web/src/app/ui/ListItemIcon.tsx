import React from 'react'
import { cx } from './util'

export type ListItemIconProps = React.HTMLAttributes<HTMLSpanElement>

/** Fixed-width icon slot on the left of a list row. */
export default function ListItemIcon(
  props: ListItemIconProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <span
      {...rest}
      className={cx(
        'flex h-6 w-6 shrink-0 items-center justify-center text-ink-soft',
        className,
      )}
    >
      {children}
    </span>
  )
}
