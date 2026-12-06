import React, { useEffect, useRef } from 'react'
import NavBar from './NavBar'

/*
 * The < md navigation drawer: a fixed panel plus a backdrop.
 *
 * Written by hand rather than SwipeableDrawer so the whole shell is
 * Tailwind-only: Escape closes, a backdrop click closes, the body's scroll is
 * locked while open, and focus moves into the panel (and back out on close).
 */

interface MobileSideBarProps {
  open: boolean
  onClose: () => void
}

export default function MobileSideBar(
  props: MobileSideBarProps,
): React.JSX.Element | null {
  const { open, onClose } = props
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const restoreFocusRef = useRef<HTMLElement | null>(null)

  // Escape to close.
  useEffect(() => {
    if (!open) return

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // Lock the body's scroll and move focus into (and out of) the panel.
  useEffect(() => {
    if (!open) return

    const { body } = document
    const previousOverflow = body.style.overflow
    body.style.overflow = 'hidden'

    restoreFocusRef.current = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()

    return () => {
      body.style.overflow = previousOverflow
      restoreFocusRef.current?.focus?.()
      restoreFocusRef.current = null
    }
  }, [open])

  if (!open) return null

  return (
    <div className='fixed inset-0 z-50 md:hidden'>
      <div
        aria-hidden
        className='absolute inset-0 bg-black/40 transition-opacity'
        onClick={onClose}
      />

      <div
        aria-label='Main navigation'
        aria-modal='true'
        className='scrollbar-thin absolute inset-y-0 left-0 flex w-[17rem] max-w-[85vw]
          flex-col overflow-y-auto border-r border-line bg-surface shadow-xl
          transition-transform duration-200'
        role='dialog'
      >
        <div className='flex justify-end px-2 pt-2'>
          <button
            aria-label='Close navigation menu'
            className='ga-icon-btn'
            onClick={onClose}
            ref={closeButtonRef}
            type='button'
          >
            <svg
              aria-hidden
              className='h-5 w-5'
              fill='none'
              stroke='currentColor'
              strokeWidth='2'
              viewBox='0 0 24 24'
            >
              <path
                d='M6 6l12 12M18 6 6 18'
                strokeLinecap='round'
                strokeLinejoin='round'
              />
            </svg>
          </button>
        </div>

        <NavBar />
      </div>
    </div>
  )
}
