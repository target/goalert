import React from 'react'
import { cx } from './util'

export type ListItemSecondaryActionProps = React.HTMLAttributes<HTMLSpanElement>

/** Action pinned to the right edge of a list row. */
export default function ListItemSecondaryAction(
  props: ListItemSecondaryActionProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <span
      {...rest}
      className={cx(
        'absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-1',
        className,
      )}
    >
      {children}
    </span>
  )
}
