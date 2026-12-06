import React from 'react'
import { cx } from './util'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accepted for MUI parity; maps to a shadow. */
  raised?: boolean
  variant?: 'elevation' | 'outlined'
  onClick?: React.MouseEventHandler<HTMLDivElement>
}

/** A plain surface container. */
export default function Card(props: CardProps): React.ReactElement {
  const { raised, variant: _variant, className, children, ...rest } = props

  return (
    <div {...rest} className={cx('ga-card', raised && 'shadow-md', className)}>
      {children}
    </div>
  )
}
