import React, { useEffect, useRef, useState } from 'react'
import { Logout } from '../../icons'
import { useDispatch } from 'react-redux'
import { Dispatch, AnyAction } from 'redux'
import { authLogout } from '../../actions'
import ThemePicker from '../../theme/ThemePicker'
import { CurrentUserAvatar } from '../../util/avatars'
import AppLink from '../../util/AppLink'
import { useSessionInfo } from '../../util/RequireConfig'

/*
 * The avatar button in the app bar, and its profile/theme menu.
 *
 * Hand-rolled popover (MUI's Popover required a theme and an anchor element):
 * the panel is positioned absolutely against the button, closes on Escape,
 * outside click, or navigation.
 */
export default function UserSettingsPopover(): React.JSX.Element {
  const { userName } = useSessionInfo()
  const firstName = userName?.split(' ')[0]

  const dispatch: Dispatch<AnyAction> = useDispatch()
  const logout = (): AnyAction => dispatch(authLogout(true) as AnyAction)

  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: MouseEvent | TouchEvent): void => {
      const node = containerRef.current
      if (node && !node.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Move focus into the panel when it opens.
  useEffect(() => {
    if (open) panelRef.current?.focus()
  }, [open])

  return (
    <div className='relative shrink-0' ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup='menu'
        aria-label='Manage Profile'
        className='ga-icon-btn'
        onClick={() => setOpen(!open)}
        type='button'
      >
        <CurrentUserAvatar />
      </button>

      {open && (
        <div
          aria-label='Profile settings'
          className='absolute top-full right-0 z-50 mt-1 w-[min(18rem,calc(100vw-1rem))]
            rounded-xl border border-line bg-surface p-3 shadow-lg'
          data-cy='manage-profile'
          ref={panelRef}
          role='menu'
          tabIndex={-1}
        >
          <div className='flex flex-col gap-3'>
            <p className='text-base font-semibold text-ink'>
              Hello, {firstName}!
            </p>

            <AppLink
              className='ga-btn ga-btn-outline w-full'
              onClick={() => setOpen(false)}
              to='/profile'
            >
              Manage Profile
            </AppLink>

            <ThemePicker />

            <button
              className='ga-btn ga-btn-ghost w-full text-err'
              onClick={(e) => {
                e.preventDefault()
                logout()
              }}
              type='button'
            >
              <Logout aria-hidden className='h-4 w-4' />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
