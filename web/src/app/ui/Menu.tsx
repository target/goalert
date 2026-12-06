import React from 'react'
import { cx } from './util'

export interface MenuProps extends React.HTMLAttributes<HTMLUListElement> {
  open: boolean
  onClose: (event: React.SyntheticEvent) => void
  children?: React.ReactNode
  /** Accepted for MUI parity; the menu anchors to its own wrapper. */
  anchorEl?: Element | null
  anchorOrigin?: Record<string, unknown>
  transformOrigin?: Record<string, unknown>
  PaperProps?: Record<string, unknown>
  MenuListProps?: Record<string, unknown>
  /** Keep focus on the trigger instead of moving into the menu. */
  disableAutoFocus?: boolean
  /** Render the menu above its trigger rather than below. */
  anchorTop?: boolean
}

/**
 * A popover anchored to its trigger.
 *
 * There is no portal and no positioning library: the wrapper is `relative`
 * and the menu is absolutely positioned inside it. It closes on an outside
 * `mousedown` and on Escape.
 *
 * Use it like MUI's `Menu` + `MenuItem`, but wrap the trigger and the menu in
 * the same relative parent — the component renders its own wrapper.
 */
export default function Menu(props: MenuProps): React.ReactElement | null {
  const {
    open,
    onClose,
    children,
    anchorEl: _anchorEl,
    anchorOrigin: _anchorOrigin,
    transformOrigin: _transformOrigin,
    PaperProps: _paperProps,
    MenuListProps: _menuListProps,
    disableAutoFocus: _disableAutoFocus,
    anchorTop,
    className,
    ...rest
  } = props

  const wrapperRef = React.useRef<HTMLSpanElement>(null)

  React.useEffect((): (() => void) | void => {
    if (!open) return

    const onMouseDown = (event: MouseEvent): void => {
      const node = wrapperRef.current
      if (node && !node.contains(event.target as Node))
        onClose(event as unknown as React.SyntheticEvent)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape')
        onClose(event as unknown as React.SyntheticEvent)
    }

    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)

    return (): void => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <span
      ref={wrapperRef}
      className={cx('relative inline-flex', className)}
      {...(rest as React.HTMLAttributes<HTMLSpanElement>)}
    >
      <ul
        role='menu'
        className={cx(
          'absolute z-50 min-w-48 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-lg',
          anchorTop ? 'bottom-full left-0 mb-1' : 'top-full left-0 mt-1',
        )}
      >
        {children}
      </ul>
    </span>
  )
}
