import React from 'react'
import { cx } from './util'

export interface CardHeaderProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode
  subheader?: React.ReactNode
  action?: React.ReactNode
  avatar?: React.ReactNode
  /**
   * Rendered as the title element — MUI used `'h3'`, `'h2'`, etc. so sections
   * keep their heading semantics.
   */
  component?: React.ElementType
  /** Accepted for MUI parity; ignored. */
  titleTypographyProps?: Record<string, unknown>
  subheaderTypographyProps?: Record<string, unknown>
}

export default function CardHeader(props: CardHeaderProps): React.ReactElement {
  const {
    title,
    subheader,
    action,
    avatar,
    component: Title = 'div',
    titleTypographyProps: _ttp,
    subheaderTypographyProps: _stp,
    className,
    children,
    ...rest
  } = props

  return (
    <div
      {...rest}
      className={cx(
        'flex items-start gap-3 border-b border-line px-4 py-3',
        className,
      )}
    >
      {avatar && <span className='shrink-0'>{avatar}</span>}
      <div className='min-w-0 flex-1'>
        {title !== undefined && title !== null && (
          <Title className='truncate text-base font-semibold text-ink'>
            {title}
          </Title>
        )}
        {subheader !== undefined && subheader !== null && (
          <div className='truncate text-sm text-ink-soft'>{subheader}</div>
        )}
      </div>
      {action && <span className='shrink-0'>{action}</span>}
      {children}
    </div>
  )
}
