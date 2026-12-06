/**
 * @jest-environment jsdom
 */

/*
 * The repo's jest config has no `testEnvironment`, so this file opts into jsdom
 * with the pragma above rather than changing the shared config. The pragma has
 * to come before any other comment for jest to see it.
 *
 * jsdom 26 also lacks the WHATWG globals `react-dom/server` touches at import
 * time, and esbuild-jest hoists every ESM `import` above a file's statements,
 * so the backfill lives in `./jsdomGlobals` and is imported first.
 */
import './jsdomGlobals'

import React from 'react'
import { createRoot } from 'react-dom/client'
import RadioGroupContext, { RadioGroupContextValue } from './RadioGroupContext'
import Radio from './Radio'
import FormControlLabel from './FormControlLabel'

/** `globalThis.IS_REACT_ACT_ENVIRONMENT` is what silences React's act warning. */
;(globalThis as unknown as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT =
  true

interface OptionState {
  cy: string | null
  name: string
  checked: boolean
  disabled: boolean
}

/**
 * Renders `children` under a `RadioGroup` context and reports what each option
 * ended up with.
 *
 * The name/checked/disabled wiring *is* the whole job `RadioGroup` does, so it
 * is what gets asserted; rendering through a real root (rather than
 * `renderToStaticMarkup`) is what makes the `checked` property reflect.
 */
function optionsUnderGroup(
  group: { value?: string; name?: string; disabled?: boolean },
  children: React.ReactElement,
): OptionState[] {
  const context: RadioGroupContextValue = {
    value: group.value,
    name: group.name,
    disabled: !!group.disabled,
    onChange: (): void => {},
  }

  const container = document.createElement('div')
  document.body.appendChild(container)

  const root = createRoot(container)
  React.act((): void => {
    root.render(
      <RadioGroupContext.Provider value={context}>
        {children}
      </RadioGroupContext.Provider>,
    )
  })

  const options = Array.from(container.querySelectorAll('label')).map(
    (label) => {
      const input = label.querySelector('input') as HTMLInputElement
      return {
        cy: label.getAttribute('data-cy'),
        name: input.name,
        checked: input.checked,
        disabled: input.disabled,
      }
    },
  )

  React.act((): void => {
    root.unmount()
  })

  return options
}

describe('RadioGroup context', () => {
  it('gives every option the group name and checks the selected one', () => {
    const options = optionsUnderGroup(
      { name: 'choice', value: 'no' },
      <React.Fragment>
        <FormControlLabel
          data-cy='choice.yes'
          value='yes'
          control={<Radio />}
          label='Yes'
        />
        <FormControlLabel
          data-cy='choice.no'
          value='no'
          control={<Radio />}
          label='No'
        />
      </React.Fragment>,
    )

    expect(options).toHaveLength(2)

    // The label is what carries `data-cy`, and it wraps its control.
    const [yes, no] = options
    expect(yes.cy).toBe('choice.yes')
    expect(no.cy).toBe('choice.no')

    // Every radio in the group shares the group's `name`.
    expect(yes.name).toBe('choice')
    expect(no.name).toBe('choice')

    // Exactly one is checked, and it is the one matching `value`.
    expect(yes.checked).toBe(false)
    expect(no.checked).toBe(true)
  })

  it('disables an option whose label says so', () => {
    const [option] = optionsUnderGroup(
      { name: 'rot', value: 'weekly' },
      <FormControlLabel
        data-cy='rot.weekly'
        disabled
        value='weekly'
        control={<Radio />}
        label='Weekly'
      />,
    )

    expect(option.cy).toBe('rot.weekly')
    expect(option.disabled).toBe(true)
  })

  it('disables every option when the group is disabled', () => {
    const options = optionsUnderGroup(
      { name: 'rot', value: 'weekly', disabled: true },
      <React.Fragment>
        <FormControlLabel
          data-cy='rot.weekly'
          value='weekly'
          control={<Radio />}
          label='Weekly'
        />
        <FormControlLabel
          data-cy='rot.daily'
          value='daily'
          control={<Radio />}
          label='Daily'
        />
      </React.Fragment>,
    )

    expect(options.map((option) => option.disabled)).toEqual([true, true])
  })
})
