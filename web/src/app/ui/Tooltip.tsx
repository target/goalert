import React from 'react'
import { cx } from './util'

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

export interface TooltipProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'title'> {
  title?: React.ReactNode
  children?: React.ReactNode
  placement?: TooltipPlacement
  /** Accepted for MUI parity; ignored. */
  arrow?: boolean
  enterDelay?: number
  leaveDelay?: number
  disableHoverListener?: boolean
  disableFocusListener?: boolean
  enterNextDelay?: number
  enterTouchDelay?: number
  leaveTouchDelay?: number
  /**
   * Lands on the wrapper element; the bubble derives `<value>-popper` from it.
   * Declared here because `React.HTMLAttributes` has no `data-*` index
   * signature, so `rest['data-cy']` would not type-check.
   */
  'data-cy'?: string
}

/**
 * Positioned with the `group`/`group-hover:` utilities rather than a portal,
 * so there is no positioning library and no z-index stacking games.
 *
 * When `title` is a string it is also set as the native `title`, which gives
 * touch users (and long-press) a fallback the CSS tooltip cannot provide.
 *
 * The bubble carries `data-cy="<wrapper's data-cy>-popper"`. MUI rendered its
 * bubble through a Popper `<div>`, so specs already target `<trigger>-popper`.
 */
export default function Tooltip(props: TooltipProps): React.ReactElement {
  const {
    title,
    children,
    placement = 'top',
    arrow: _arrow,
    enterDelay: _enterDelay,
    leaveDelay: _leaveDelay,
    disableHoverListener: _disableHoverListener,
    disableFocusListener: _disableFocusListener,
    enterNextDelay: _enterNextDelay,
    enterTouchDelay: _enterTouchDelay,
    leaveTouchDelay: _leaveTouchDelay,
    className,
    ...rest
  } = props

  // `data-cy` is on `TooltipProps` rather than in `rest`, so it has to be
  // re-attached explicitly below.
  const { 'data-cy': dataCy } = props

  const positionClasses: Record<TooltipPlacement, string> = {
    top: 'bottom-full left-1/2 mb-1 -translate-x-1/2',
    bottom: 'top-full left-1/2 mt-1 -translate-x-1/2',
    left: 'right-full top-1/2 mr-1 -translate-y-1/2',
    right: 'left-full top-1/2 ml-1 -translate-y-1/2',
  }

  if (title === undefined || title === null || title === '') {
    return (
      <span
        {...rest}
        data-cy={dataCy}
        className={cx('group relative inline-flex', className)}
      >
        {children}
      </span>
    )
  }

  const text = typeof title === 'string' ? title : undefined

  return (
    <span
      {...rest}
      title={text}
      className={cx('group relative inline-flex', className)}
    >
      {children}
      <span
        role='tooltip'
        data-cy={dataCy === undefined ? undefined : `${dataCy}-popper`}
        className={cx(
          'pointer-events-none absolute z-40 w-max max-w-64 rounded bg-ink px-2 py-1 text-xs font-normal whitespace-normal text-surface opacity-0 shadow transition-opacity',
          'group-hover:opacity-100 group-focus-visible:opacity-100',
          positionClasses[placement],
        )}
      >
        {title}
      </span>
    </span>
  )
}
