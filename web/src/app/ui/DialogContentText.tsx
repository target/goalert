import React from 'react'
import { cx } from './util'

export type DialogContentTextProps = React.HTMLAttributes<HTMLParagraphElement>

export default function DialogContentText(
  props: DialogContentTextProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <p {...rest} className={cx('text-sm text-ink-soft', className)}>
      {children}
    </p>
  )
}
