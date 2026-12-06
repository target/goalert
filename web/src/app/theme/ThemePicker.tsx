import React, { useState } from 'react'
import { Circle, Palette } from '../icons'
import { DEFAULT_SOURCE_COLOR, ThemeContext } from './themeConfig'

/*
 * Appearance picker: light/system/dark plus the accent colour.
 *
 * Renders as plain Tailwind-marked-up controls (no ToggleButtonGroup, no `sx`)
 * so it fits inside the user-settings popover on a 375px screen.
 */

type ModeOption = {
  value: 'light' | 'system' | 'dark'
  label: string
  icon: React.JSX.Element
}

const MODES: Array<ModeOption> = [
  {
    value: 'light',
    label: 'Light',
    icon: (
      <svg
        aria-hidden
        className='h-4 w-4'
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5 1.8 2.9L17 4.2l-.3 3.4 3.4.3-2.2 2.6 2.2 2.6-3.4.3.3 3.4-3.2-.7L12 19l-1.8-2.9-3.2.7.3-3.4-3.4-.3 2.2-2.6-2.2-2.6 3.4-.3L7 4.2l3.2.7L12 2Z' />
      </svg>
    ),
  },
  {
    value: 'system',
    label: 'System',
    icon: (
      <svg
        aria-hidden
        className='h-4 w-4'
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm-9 3h2.1a7 7 0 0 1 .9-2.2L4.8 7.4 6 6.2l1.4 1.2A7 7 0 0 1 9.6 6.4V4.3h2v2.1a7 7 0 0 1 2.2.9l1.4-1.1 1.2 1.2-1.2 1.4c.4.7.7 1.4.9 2.2h2.1v2h-2.1a7 7 0 0 1-.9 2.2l1.2 1.4-1.2 1.2-1.4-1.2a7 7 0 0 1-2.2.9v2.1h-2v-2.1a7 7 0 0 1-2.2-.9l-1.4 1.2-1.2-1.2 1.2-1.4a7 7 0 0 1-.9-2.2H3v-2Z' />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: (
      <svg
        aria-hidden
        className='h-4 w-4'
        viewBox='0 0 24 24'
        fill='currentColor'
      >
        <path d='M12.7 2a7.5 7.5 0 0 0 8.1 11.4A9 9 0 1 1 12.7 2Z' />
      </svg>
    ),
  },
]

function ExpandMoreIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden
      className='h-4 w-4'
      viewBox='0 0 24 24'
      fill='currentColor'
    >
      <path d='M16.6 8.6 12 13.2 7.4 8.6 6 10l6 6 6-6-1.4-1.4Z' />
    </svg>
  )
}

function ExpandLessIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden
      className='h-4 w-4'
      viewBox='0 0 24 24'
      fill='currentColor'
    >
      <path d='M12 8 6 14l1.4 1.4L12 10.8l4.6 4.6L18 14l-6-6Z' />
    </svg>
  )
}

export default function ThemePicker(): React.JSX.Element {
  const { themeMode, setThemeMode, sourceColor, setSourceColor } =
    React.useContext(ThemeContext)
  const [showMore, setShowMore] = useState(false)

  const defaultSelected = sourceColor === DEFAULT_SOURCE_COLOR
  const customSelected = !defaultSelected

  const optionClass = (selected: boolean): string =>
    [
      'flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2',
      'rounded-md px-3 text-sm font-medium transition-colors',
      selected
        ? 'bg-brand-soft text-brand'
        : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
    ].join(' ')

  const rowClass = (selected: boolean): string =>
    [
      'ga-row min-h-11 w-full cursor-pointer rounded-md border-0 bg-transparent',
      'text-left text-sm font-medium transition-colors',
      selected
        ? 'text-brand'
        : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
    ].join(' ')

  return (
    <div className='flex w-full flex-col gap-2'>
      <span className='ga-label mb-0'>Appearance</span>

      <div
        role='radiogroup'
        aria-label='Theme mode'
        className='flex w-full items-center gap-1 rounded-lg border border-line-strong p-1'
      >
        {MODES.map(({ value, label, icon }) => (
          <button
            key={value}
            type='button'
            role='radio'
            aria-checked={themeMode === value}
            className={optionClass(themeMode === value)}
            onClick={() => setThemeMode(value)}
          >
            {icon}
            {label}
          </button>
        ))}
        <button
          type='button'
          aria-label='More Options'
          aria-expanded={showMore}
          className={optionClass(showMore)}
          onClick={() => setShowMore(!showMore)}
        >
          {showMore ? <ExpandMoreIcon /> : <ExpandLessIcon />}
        </button>
      </div>

      {showMore && (
        <div className='flex flex-col gap-1 rounded-lg border border-line p-1'>
          <button
            type='button'
            className={rowClass(defaultSelected)}
            onClick={() => setSourceColor(DEFAULT_SOURCE_COLOR)}
          >
            <Circle
              aria-hidden
              className={
                defaultSelected ? 'text-brand' : 'text-ink-faint text-base'
              }
            />
            Default
          </button>

          <button
            type='button'
            className={rowClass(customSelected)}
            onClick={() => {
              document.getElementById('custom-color-picker')?.click()
            }}
          >
            <Palette
              aria-hidden
              className={
                customSelected ? 'text-brand' : 'text-ink-faint text-base'
              }
            />
            Choose Color...
            {/* The native picker is visually hidden but must stay clickable. */}
            <input
              id='custom-color-picker'
              aria-label='Choose accent color'
              className='sr-only'
              onChange={(e) => setSourceColor(e.target.value)}
              // onInput is required for Cypress to execute a `trigger:input`.
              onInput={(e) => setSourceColor(e.currentTarget.value)}
              type='color'
              value={sourceColor}
            />
          </button>
        </div>
      )}
    </div>
  )
}
