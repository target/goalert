import React from 'react'
import { cx } from './util'

export type SkeletonVariant = 'text' | 'circular' | 'rectangular'

export interface SkeletonProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: SkeletonVariant
  /** Any CSS length: `'100%'`, `'12rem'`, a number of pixels, etc. */
  width?: number | string
  height?: number | string
  /** Accepted for MUI parity; ignored. */
  animation?: 'wave' | 'pulse' | false
}

function toCss(value: number | string | undefined): string | undefined {
  if (value === undefined) return undefined
  return typeof value === 'number' ? `${value}px` : value
}

const VARIANT_CLASSES: Record<SkeletonVariant, string> = {
  text: 'h-4 w-full',
  circular: 'rounded-full',
  rectangular: 'rounded-lg',
}

export default function Skeleton(props: SkeletonProps): React.ReactElement {
  const {
    variant = 'text',
    width,
    height,
    animation: _animation,
    className,
    style,
    ...rest
  } = props

  return (
    <span
      {...rest}
      aria-hidden
      className={cx('ga-skeleton', VARIANT_CLASSES[variant], className)}
      style={{ ...style, width: toCss(width), height: toCss(height) }}
    />
  )
}
