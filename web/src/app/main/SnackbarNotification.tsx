import React, { ReactNode, useEffect, useState } from 'react'
import { Close } from '../icons'

type Notification = {
  message: string
  severity: 'info' | 'error'
  action?: ReactNode
}

interface NotificationContextParams {
  notification?: Notification
  setNotification: (n: Notification) => void

  /** Clears the current notification (and hides it). */
  clearNotification: () => void
}

/** Auto-dismiss delay; errors stay until dismissed. */
const AUTOHIDE_MS = 6000

export const NotificationContext =
  React.createContext<NotificationContextParams>({
    notification: undefined,
    setNotification: () => {},
    clearNotification: () => {},
  })
NotificationContext.displayName = 'NotificationContext'

interface NotificationProviderProps {
  children: ReactNode
}

const severityClass = (severity?: 'info' | 'error'): string =>
  severity === 'error'
    ? 'bg-err text-white'
    : 'bg-ink-soft text-canvas dark:bg-surface-2 dark:text-ink'

export const NotificationProvider = (
  props: NotificationProviderProps,
): React.JSX.Element => {
  const [notification, setNotification] = useState<Notification>()
  const [open, setOpen] = useState(false)

  // Non-error notifications dismiss themselves.
  useEffect(() => {
    if (!open || notification?.severity === 'error') return

    const timer = setTimeout(() => setOpen(false), AUTOHIDE_MS)
    return () => clearTimeout(timer)
  }, [open, notification])

  const close = (): void => {
    setOpen(false)
    setNotification(undefined)
  }

  return (
    <NotificationContext.Provider
      value={{
        notification,
        setNotification: (n) => {
          setNotification(n)
          setOpen(true)
        },
        clearNotification: close,
      }}
    >
      {props.children}

      {/* Bottom-anchored on mobile, bottom-right from `sm` up. */}
      {open && notification && (
        <div
          aria-live='polite'
          className='pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex
            sm:inset-x-auto sm:right-4 sm:max-w-md'
          role='status'
        >
          <div
            className={
              'pointer-events-auto flex w-full items-center gap-3 rounded-xl ' +
              'px-4 py-3 shadow-lg ' +
              severityClass(notification.severity)
            }
          >
            <span className='min-w-0 flex-1 text-sm font-medium'>
              {notification.message}
            </span>

            {notification.action}

            <button
              aria-label='Dismiss notification'
              className='-mr-2 shrink-0 rounded-md p-2 hover:bg-black/10'
              onClick={close}
              type='button'
            >
              <Close aria-hidden className='h-4 w-4' />
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  )
}
