import React from 'react'
import { cx } from './util'

export type DialogContentProps = React.HTMLAttributes<HTMLDivElement>

export default function DialogContent(
  props: DialogContentProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <div {...rest} className={cx('flex-1 px-4 py-3', className)}>
      {children}
    </div>
  )
}
