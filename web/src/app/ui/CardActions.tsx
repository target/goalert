import React from 'react'
import { cx } from './util'

export type CardActionsProps = React.HTMLAttributes<HTMLDivElement>

/** Right-aligned row of card footer actions, separated from the body. */
export default function CardActions(
  props: CardActionsProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <div
      {...rest}
      className={cx(
        'flex items-center justify-end gap-2 border-t border-line px-4 py-3',
        className,
      )}
    >
      {children}
    </div>
  )
}
