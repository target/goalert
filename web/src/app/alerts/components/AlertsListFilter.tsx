import React, { useState } from 'react'
import { Button, IconButton, Switch, cx } from '../../ui'
import { FilterList } from '../../icons'
import { useURLParam, useResetURLParams } from '../../actions'
import { useIsWidthDown } from '../../util/useWidth'

const STATUSES: Array<[string, string]> = [
  ['active', 'Active'],
  ['unacknowledged', 'Unacknowledged'],
  ['acknowledged', 'Acknowledged'],
  ['closed', 'Closed'],
  ['all', 'All'],
]

interface AlertsListFilterProps {
  allowShowAll?: boolean
}

/**
 * The "Filter Alerts" control rendered in the list toolbar.
 *
 * MUI's `Popover` + `SwipeableDrawer` pair (and the `Hidden` pair selecting
 * between them) is replaced by a single panel that is anchored to its trigger —
 * the same shape as `util/FilterContainer`, which is what the app's other
 * filters use.
 */
export default function AlertsListFilter(
  props: AlertsListFilterProps,
): React.JSX.Element {
  const [show, setShow] = useState(false)

  const [filter, setFilter] = useURLParam<string>('filter', 'active')
  const [allServices, setAllServices] = useURLParam<boolean>(
    'allServices',
    false,
  )
  const [showAsFullTime, setShowAsFullTime] = useURLParam<boolean>(
    'fullTime',
    false,
  )
  const resetAll = useResetURLParams('filter', 'allServices', 'fullTime') // don't reset search param
  const isMobile = useIsWidthDown('md')

  /*
   * The panel is anchored under its trigger. `FilterContainer` does the same,
   * but this one also renders the mobile radio group, so the positioning is
   * inlined rather than delegated.
   */
  const panelClasses = cx(
    'absolute top-full right-0 z-40 mt-1 flex flex-col gap-2 rounded-lg',
    'border border-line bg-surface p-3 shadow-lg',
    isMobile ? 'w-[calc(100vw-2rem)]' : 'w-[17em]',
  )

  return (
    <span className='relative inline-flex'>
      <IconButton
        aria-label='Filter Alerts'
        aria-expanded={show}
        aria-haspopup='dialog'
        onClick={(): void => setShow(!show)}
        title='Filter Alerts'
      >
        <FilterList />
      </IconButton>

      {show && (
        <div role='dialog' aria-label='Alert filters' className={panelClasses}>
          {props.allowShowAll && (
            <Switch
              label='Include All Services'
              aria-label='Include All Services Toggle'
              data-cy='toggle-favorites'
              checked={allServices}
              onChange={(): void => setAllServices(!allServices)}
            />
          )}
          <Switch
            label='Show full timestamps'
            aria-label='Show full timestamps toggle'
            name='toggle-full-time'
            checked={showAsFullTime}
            onChange={(): void => setShowAsFullTime(!showAsFullTime)}
          />

          {isMobile && (
            <fieldset className='border-0 p-0'>
              <legend className='sr-only'>Alert Status Filters</legend>
              {STATUSES.map(([value, label]) => (
                <label key={value} className='ga-radio-row'>
                  <input
                    type='radio'
                    className='mt-1 h-4 w-4 shrink-0 border-line-strong'
                    name='status-filters'
                    value={value}
                    checked={filter === value}
                    onChange={(): void => setFilter(value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
          )}

          <div className='flex justify-end gap-1'>
            <Button variant='text' onClick={resetAll}>
              Reset
            </Button>
            <Button variant='contained' onClick={(): void => setShow(false)}>
              Done
            </Button>
          </div>
        </div>
      )}
    </span>
  )
}
