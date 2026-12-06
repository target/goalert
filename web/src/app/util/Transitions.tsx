import React, { ReactNode } from 'react'
import { cx } from '../ui/util'

/*
 * MUI's `Fade` and `Slide`, replaced by CSS transitions.
 *
 * Both keep their MUI prop names (`in`, `mountOnExit`, `unmountOnExit`,
 * `timeout`, `direction`) so call sites do not change; `in` controls
 * visibility and `unmountOnExit` means "do not render at all when closed".
 */

type Direction = 'up' | 'down' | 'left' | 'right'

export interface TransitionProps {
  children?: ReactNode
  in?: boolean
  direction?: Direction
  mountOnEnter?: boolean
  unmountOnExit?: boolean
  /** Accepted for MUI parity; the durations below are fixed. */
  timeout?: number
  className?: string
  style?: React.CSSProperties
}

const DIRECTION_CLASSES: Record<Direction, string> = {
  up: 'data-[state=closed]:translate-y-4',
  down: 'data-[state=closed]:-translate-y-4',
  left: 'data-[state=closed]:translate-x-4',
  right: 'data-[state=closed]:-translate-x-4',
}

function shouldRender(props: TransitionProps): boolean {
  if (props.in) return true
  if (props.unmountOnExit && !props.mountOnEnter) return false
  return true
}

const TRANSITION_CLASSES =
  'transition-[transform,opacity] duration-200 ease-in-out motion-reduce:transition-none'

export const FadeTransition = React.forwardRef<HTMLDivElement, TransitionProps>(
  function FadeTransition(props, ref): React.JSX.Element | null {
    const { in: open, className, style, children } = props
    if (!shouldRender(props)) return null

    return (
      <div
        ref={ref}
        data-state={open ? 'open' : 'closed'}
        className={cx(
          TRANSITION_CLASSES,
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
          className,
        )}
        style={style}
      >
        {children}
      </div>
    )
  },
)
FadeTransition.displayName = 'FadeTransition'

export const SlideTransition = React.forwardRef<
  HTMLDivElement,
  TransitionProps
>(function SlideTransition(props, ref): React.JSX.Element | null {
  const { children, in: open, direction = 'left', className, style } = props
  if (!shouldRender(props)) return null

  return (
    <div
      ref={ref}
      data-state={open ? 'open' : 'closed'}
      className={cx(
        TRANSITION_CLASSES,
        DIRECTION_CLASSES[direction],
        open ? 'translate-x-0 translate-y-0 opacity-100' : 'opacity-0',
        className,
      )}
      style={style}
    >
      {children}
    </div>
  )
})
SlideTransition.displayName = 'SlideTransition'
