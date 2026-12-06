import React from 'react'
import { createPortal } from 'react-dom'
import { cx } from './util'

export type DialogMaxWidth = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export interface DialogProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean
  onClose: (event: React.SyntheticEvent) => void
  fullScreen?: boolean
  maxWidth?: DialogMaxWidth
  'aria-labelledby'?: string
  'aria-describedby'?: string
  /** Accepted for MUI parity; ignored. */
  scroll?: 'body' | 'paper'
  PaperProps?: Record<string, unknown>
  disableBackdropClick?: boolean
  disableEscapeKeyDown?: boolean
}

const MAX_WIDTH_CLASSES: Record<string, string> = {
  xs: 'sm:max-w-xs',
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-2xl',
  lg: 'sm:max-w-4xl',
  xl: 'sm:max-w-6xl',
}

/**
 * Modal dialog: a bottom sheet on phones, a centered card from `sm` up.
 *
 * Rendered into `document.body` via a portal. Body scroll is locked while
 * open, Escape and backdrop clicks close it, and focus moves into the dialog
 * on open and back to the previously focused element on close.
 */
export default function Dialog(props: DialogProps): React.ReactElement | null {
  const {
    open,
    onClose,
    children,
    fullScreen,
    maxWidth = 'sm',
    scroll: _scroll,
    PaperProps: _paperProps,
    disableBackdropClick,
    disableEscapeKeyDown,
    className,
    ...rest
  } = props

  const panelRef = React.useRef<HTMLDivElement>(null)
  const restoreFocusRef = React.useRef<HTMLElement | null>(null)

  React.useEffect((): (() => void) | void => {
    if (!open || typeof document === 'undefined') return

    const previouslyFocused = document.activeElement as HTMLElement | null
    restoreFocusRef.current = previouslyFocused

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && !disableEscapeKeyDown)
        onClose(event as unknown as React.SyntheticEvent)
    }
    document.addEventListener('keydown', onKeyDown)

    // Focus the first focusable element so keyboard users land inside.
    const focusTimer = window.setTimeout(() => {
      const target =
        panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) ??
        panelRef.current
      target?.focus()
    }, 0)

    return (): void => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      restoreFocusRef.current?.focus?.()
    }
  }, [open, onClose, disableEscapeKeyDown])

  if (!open || typeof document === 'undefined') return null

  const sizing = fullScreen
    ? 'inset-0 rounded-none'
    : cx(
        // Mobile: a full-width sheet pinned to the bottom.
        'inset-x-0 bottom-0 max-h-[90vh] rounded-t-2xl',
        // sm and up: a centered, rounded card.
        'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[85vh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:w-full',
        maxWidth ? MAX_WIDTH_CLASSES[maxWidth] : undefined,
      )

  return createPortal(
    <div className='fixed inset-0 z-50 flex flex-col'>
      <div
        aria-hidden
        className='absolute inset-0 bg-ink/40'
        onClick={(): void => {
          if (!disableBackdropClick) onClose(new Event('backdrop') as never)
        }}
      />
      <div
        {...rest}
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        tabIndex={-1}
        className={cx(
          'relative m-0 flex flex-col overflow-y-auto bg-surface shadow-xl outline-none',
          'max-sm:w-full',
          sizing,
          className,
        )}
      >
        {' '}
        {children}
      </div>
    </div>,
    document.body,
  )
}
