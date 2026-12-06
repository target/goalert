import React from 'react'
import { cx } from './util'

export interface SpinnerProps
  extends Omit<React.HTMLAttributes<SVGSVGElement>, 'size'> {
  /** Diameter in pixels. */
  size?: number
  thickness?: number
  /**
   * Any other `data-*` attribute is forwarded to the `<svg>`. They are
   * enumerated here (rather than left to an index signature) so the attribute
   * survives destructuring and still typechecks against the rest of the props.
   */
  'data-cy'?: string
  'data-testid'?: string
  'data-cy-ready'?: boolean
  [attr: string]: unknown
}

/**
 * CSS-only spinner: an SVG ring plus `animate-spin`.
 *
 * No portal, no keyframes of its own — Tailwind's `animate-spin` does it.
 */
export default function Spinner(props: SpinnerProps): React.ReactElement {
  const { size = 24, thickness = 3, className, ...rest } = props
  const forwarded = rest as Record<string, unknown>

  return (
    <svg
      {...forwarded}
      className={cx('animate-spin text-brand', className)}
      width={size}
      height={size}
      viewBox='0 0 50 50'
      role='status'
      aria-label='Loading'
    >
      <circle
        cx='25'
        cy='25'
        r='20'
        fill='none'
        stroke='currentColor'
        strokeWidth={thickness}
        strokeLinecap='round'
        strokeDasharray='90 150'
        strokeOpacity='0.85'
      />
      <circle
        cx='25'
        cy='25'
        r='20'
        fill='none'
        stroke='currentColor'
        strokeWidth={thickness}
        strokeOpacity='0.2'
      />
    </svg>
  )
}

export { Spinner as CircularProgress }
