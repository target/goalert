import React from 'react'
import { Color, cx } from './util'

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  badgeContent?: React.ReactNode
  color?: Color
  variant?: 'standard' | 'dot'
  /** Values above `max` render as `"{max}+"`. */
  max?: number
  invisible?: boolean
  /** The element the badge is anchored to. */
  children?: React.ReactNode
  showZero?: boolean
}

const COLOR_CLASSES: Partial<Record<Color, string>> = {
  primary: 'bg-brand text-brand-ink',
  secondary: 'bg-ink-soft text-surface',
  error: 'bg-err text-white',
  success: 'bg-ok text-white',
  info: 'bg-info text-white',
  warning: 'bg-warn text-white',
}

function display(
  content: React.ReactNode,
  max: number | undefined,
): React.ReactNode {
  if (typeof content !== 'number' || max === undefined) return content
  return content > max ? `${max}+` : content
}

/**
 * Absolutely-positioned pill over its child.
 *
 * The wrapper is `relative inline-flex`, so a badge around an icon or a
 * button does not disturb layout.
 */
export default function Badge(props: BadgeProps): React.ReactElement {
  const {
    badgeContent,
    color = 'error',
    variant = 'standard',
    max,
    invisible,
    showZero,
    children,
    className,
    ...rest
  } = props

  const hidden =
    invisible ||
    badgeContent === undefined ||
    badgeContent === null ||
    (badgeContent === 0 && !showZero)

  const pill = (
    <span
      aria-hidden={hidden || undefined}
      className={cx(
        'absolute -right-1 -top-1 z-10 flex items-center justify-center rounded-full font-semibold',
        variant === 'dot' ? 'h-2 w-2 p-0' : 'min-w-4 px-1 text-[0.625rem]',
        hidden && 'hidden',
        COLOR_CLASSES[color],
      )}
    >
      {variant === 'dot' ? null : display(badgeContent, max)}
    </span>
  )

  if (children === undefined || children === null) {
    return (
      <span
        {...rest}
        className={cx('relative inline-flex items-center', className)}
      >
        {pill}
      </span>
    )
  }

  return (
    <span {...rest} className={cx('relative inline-flex', className)}>
      {children}
      {pill}
    </span>
  )
}
