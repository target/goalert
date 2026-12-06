import React from 'react'
import { cx } from './util'

export interface AvatarProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'color'> {
  src?: string
  alt?: string
  /** Initials or a fallback icon. */
  children?: React.ReactNode
  variant?: 'circular' | 'rounded' | 'square'
  /** Diameter in pixels. */
  size?: number
  /** MUI's `sizes` object; only `large` is read. */
  sizes?: { large?: number }
  /** Accepted for MUI parity; ignored. */
  imgProps?: Record<string, unknown>
}

const VARIANT_CLASSES: Record<string, string> = {
  circular: 'rounded-full',
  rounded: 'rounded-lg',
  square: 'rounded-none',
}

/** Avatar with an image, initials, or a neutral placeholder. */
export default function Avatar(props: AvatarProps): React.ReactElement {
  const {
    src,
    alt,
    children,
    variant = 'circular',
    size = 40,
    sizes,
    imgProps: _imgProps,
    className,
    style,
    ...rest
  } = props

  const px = size ?? sizes?.large ?? 40

  return (
    <span
      {...rest}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden bg-surface-2 text-sm font-medium text-ink-soft',
        VARIANT_CLASSES[variant],
        className,
      )}
      style={{ width: px, height: px, ...style }}
    >
      {src ? (
        <img src={src} alt={alt ?? ''} className='h-full w-full object-cover' />
      ) : (
        children
      )}
    </span>
  )
}
