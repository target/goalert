import React from 'react'
import { cx } from './util'

export type ListItemAvatarProps = React.HTMLAttributes<HTMLSpanElement>

/** Fixed-width slot on the left of a list row. */
export default function ListItemAvatar(
  props: ListItemAvatarProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <span
      {...rest}
      className={cx('flex shrink-0 items-center justify-center', className)}
    >
      {children}
    </span>
  )
}
