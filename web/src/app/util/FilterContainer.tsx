import React, { Ref, useState } from 'react'
import { Button, IconButton } from '../ui'
import { FilterList as FilterIcon } from '../icons'

export interface FilterContainerProps {
  icon?: React.ReactNode
  title?: string
  /** Spread onto the trigger `IconButton` (carries `data-cy`, `size`, …). */
  iconButtonProps?: React.ComponentProps<typeof IconButton>
  onReset?: () => void
  /** Accepted for MUI parity; the panel now anchors to its own trigger. */
  anchorRef?: Ref<HTMLElement>
  children?: React.ReactNode
}

/*
 * The filter popover used by the app-bar/list filters (`ServiceFilterContainer`,
 * `UserPhoneNumberFilterContainer`, `ScheduleShiftList`, …).
 *
 * `md` and up it is a dropdown anchored under the trigger; below `md` it becomes
 * a full-width sheet so nothing overflows a 375px viewport. One panel is
 * rendered either way — only its positioning classes change — so
 * `data-cy='filter-done'` stays in the DOM and Playwright's "not visible"
 * assertion keeps working.
 */
export default function FilterContainer({
  children,
  icon = <FilterIcon />,
  title = 'Filter',
  iconButtonProps,
  onReset,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  anchorRef: _anchorRef,
}: FilterContainerProps): React.JSX.Element {
  const [open, setOpen] = useState<boolean>(false)

  return (
    <span className='relative inline-flex'>
      <IconButton
        aria-expanded={open}
        aria-haspopup='dialog'
        onClick={(): void => setOpen((o) => !o)}
        title={title}
        {...iconButtonProps}
      >
        {icon}
      </IconButton>

      {open && (
        <div
          className={
            // Mobile: a sheet pinned under the toolbar, never wider than the
            // viewport. `md+`: a dropdown sized to its content.
            'absolute top-full left-1/2 z-40 mt-1 w-[min(22rem,calc(100vw-2rem))]' +
            ' -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0'
          }
        >
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-surface p-3 shadow-lg'>
            <div className='flex flex-col gap-3'>{children}</div>
            <div className='flex justify-end gap-1'>
              {onReset && (
                <Button
                  data-cy='filter-reset'
                  onClick={onReset}
                  type='button'
                  variant='text'
                >
                  Reset
                </Button>
              )}
              <Button
                data-cy='filter-done'
                onClick={(): void => setOpen(false)}
                type='button'
                variant='contained'
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </span>
  )
}
