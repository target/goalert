import React from 'react'
import { cx } from './util'

export type CardContentProps = React.HTMLAttributes<HTMLDivElement>

export default function CardContent(
  props: CardContentProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <div {...rest} className={cx('px-4 py-3', className)}>
      {children}
    </div>
  )
}
