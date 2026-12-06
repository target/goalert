import React from 'react'
import { cx } from './util'

export type DialogActionsProps = React.HTMLAttributes<HTMLDivElement>

/** Right-aligned action row, separated from the dialog body by a divider. */
export default function DialogActions(
  props: DialogActionsProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <div
      {...rest}
      className={cx(
        'flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3',
        className,
      )}
    >
      {children}
    </div>
  )
}
