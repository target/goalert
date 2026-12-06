import React from 'react'
import { cx } from '../ui'

export interface CollapseProps {
  /** Whether the content is shown. */
  in: boolean
  /**
   * Accepted for MUI parity. The content is always unmounted while collapsed,
   * which is what every call site in the app asks for.
   */
  unmountOnExit?: boolean
  /** Accepted for MUI parity; the animation duration is fixed in CSS. */
  timeout?: number
  className?: string
  children?: React.ReactNode
}

/**
 * Mount/unmount disclosure.
 *
 * Replaces the old Material `Collapse` (which pulled in the theme for its
 * transition) with a conditional render plus the `ga-collapse-in` animation, so
 * a collapsed section costs nothing and an expanded one fades up.
 */
export default function Collapse(
  props: CollapseProps,
): React.ReactElement | null {
  const { in: open, className, children } = props

  if (!open) return null

  return (
    <div className={cx('ga-collapse-in overflow-hidden', className)}>
      {children}
    </div>
  )
}
