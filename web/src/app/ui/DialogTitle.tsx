import React from 'react'
import { cx } from './util'

export type DialogTitleProps = React.HTMLAttributes<HTMLHeadingElement>

export default function DialogTitle(
  props: DialogTitleProps,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <h2
      {...rest}
      className={cx(
        'border-b border-line px-4 py-3 text-lg font-semibold text-ink',
        className,
      )}
    >
      {children}
    </h2>
  )
}
