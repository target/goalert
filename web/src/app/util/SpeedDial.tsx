import React from 'react'
import { cx } from '../ui/util'
import { Add } from '../icons'

/*
 * `SpeedDial`, `SpeedDialIcon` and `SpeedDialAction`, rebuilt.
 *
 * A floating action button in the bottom-right corner that expands into a
 * column of labelled actions on hover or focus. The old implementation relied
 * on MUI's `Zoom` transitions and popper-based tooltips; this one is a plain
 * positioned list.
 */

export type SpeedDialActionProps = {
  icon?: React.ReactNode
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
  tooltipTitle?: React.ReactNode
  tooltipOpen?: boolean
  'aria-label'?: string
  disabled?: boolean
}

export type SpeedDialProps = {
  children?: React.ReactNode
  ariaLabel?: string
  icon?: React.ReactNode
  open?: boolean
  onClick?: () => void
  onClose?: () => void
  onMouseEnter?: () => void
  onMouseLeave?: () => void
  className?: string
  /** Accepted for MUI parity; unmounting is unconditional here. */
  TransitionProps?: { unmountOnExit?: boolean }
  FabProps?: Record<string, unknown>
}

export interface CustomSpeedDialProps {
  label: SpeedDialProps['ariaLabel']
  actions: {
    icon: SpeedDialActionProps['icon']
    onClick: NonNullable<SpeedDialActionProps['onClick']>
    label: SpeedDialActionProps['tooltipTitle'] &
      SpeedDialActionProps['aria-label']
    disabled?: boolean
  }[]
}

export default function CustomSpeedDial(
  props: CustomSpeedDialProps,
): React.JSX.Element {
  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  // Close on an outside click or Escape, which MUI got from its popper.
  React.useEffect(() => {
    if (!open) return

    const onPointerDown = (event: MouseEvent | TouchEvent): void => {
      const node = containerRef.current
      if (node && !node.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const actions = props.actions.slice().reverse()

  return (
    <div
      className={cx(
        'fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2',
      )}
      onMouseEnter={(): void => setOpen(true)}
      onMouseLeave={(): void => setOpen(false)}
      ref={containerRef}
    >
      {open && (
        <ul className='flex list-none flex-col items-end gap-2 p-0'>
          {actions.map((action, idx) => (
            <li
              className='flex items-center gap-2'
              data-testid={'speed-dial-action-' + idx}
              key={idx}
            >
              <span
                className={cx(
                  'rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-surface shadow',
                  action.disabled && 'bg-ink-faint',
                )}
              >
                {action.label}
              </span>
              <button
                aria-label={action.label}
                className={cx(
                  'ga-btn ga-btn-primary h-11 w-11 rounded-full p-0 shadow-lg',
                  action.disabled && 'opacity-50',
                )}
                disabled={action.disabled}
                onClick={(event): void => {
                  if (action.disabled) {
                    event.stopPropagation()
                    return
                  }
                  action.onClick(event)
                  setOpen(false)
                }}
                role='menuitem'
                type='button'
              >
                {action.icon}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        aria-expanded={open}
        aria-label={props.label}
        className='ga-btn ga-btn-primary h-14 w-14 rounded-full p-0 shadow-lg'
        data-cy='page-fab'
        onClick={(): void => setOpen(!open)}
        onFocus={(): void => setOpen(true)}
        type='button'
      >
        <Add aria-hidden className='h-6 w-6' />
      </button>
    </div>
  )
}
