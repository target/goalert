import React from 'react'
import { cx } from '../../ui'
import { useURLParam } from '../../actions'

const TABS = ['active', 'unacknowledged', 'acknowledged', 'closed', 'all']

const LABELS: Record<string, string> = {
  active: 'Active',
  unacknowledged: 'Unacknowledged',
  acknowledged: 'Acknowledged',
  closed: 'Closed',
  all: 'All',
}

/**
 * The alert-status tab row rendered above the alerts list.
 *
 * MUI's `Tabs`/`Tab` are replaced by a hand-rolled `role='tablist'`: the
 * selection is the `filter` URL param, and only the selected tab is in the Tab
 * order (arrow keys, Home and End move the selection), which is what a
 * tablist's roving tabindex requires.
 */
export default function AlertsListControls(): React.JSX.Element {
  const [filter, setFilter] = useURLParam<string>('filter', 'active')

  // Unknown jargon in the URL param falls back to the default tab.
  const selected = TABS.includes(filter) ? filter : TABS[0]

  const select = (tab: string): void => {
    setFilter(tab)
    document.getElementById(`alerts-tab-${tab}`)?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>): void => {
    const idx = TABS.indexOf(selected)

    const deltas: Record<string, number> = {
      ArrowLeft: -1,
      ArrowUp: -1,
      ArrowRight: 1,
      ArrowDown: 1,
    }

    if (event.key === 'Home') {
      event.preventDefault()
      select(TABS[0])
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      select(TABS[TABS.length - 1])
      return
    }

    const delta = deltas[event.key]
    if (delta === undefined) return

    event.preventDefault()
    select(TABS[(idx + delta + TABS.length) % TABS.length])
  }

  return (
    <div
      role='tablist'
      aria-label='Alert status'
      className='flex flex-wrap items-center gap-1 rounded-lg border border-line
        bg-surface-2 p-1'
    >
      {TABS.map((tab) => {
        const active = tab === selected

        return (
          <button
            key={tab}
            id={`alerts-tab-${tab}`}
            type='button'
            role='tab'
            aria-selected={active}
            // Roving tabindex: only the selected tab is a Tab stop.
            tabIndex={active ? 0 : -1}
            onClick={(): void => select(tab)}
            onKeyDown={onKeyDown}
            className={cx(
              'min-h-9 cursor-pointer rounded-md px-3 text-sm font-semibold',
              'transition-colors',
              active
                ? 'bg-surface text-brand shadow-sm'
                : 'text-ink-soft hover:bg-surface hover:text-ink',
            )}
          >
            {LABELS[tab]}
          </button>
        )
      })}
    </div>
  )
}
