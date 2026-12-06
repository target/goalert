import React from 'react'

export interface RadioGroupContextValue {
  /** The currently selected `value`, or `undefined` for an uncontrolled group. */
  value: string | undefined
  /** The `name` shared by every radio in the group. */
  name: string | undefined
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  disabled: boolean
}

/**
 * The props of a `Radio` input.
 *
 * Lives here rather than in `Radio.tsx` so the barrel, `Radio` and
 * `FormControlLabel` can all name the type without importing the component and
 * completing a cycle.
 */
export interface RadioProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'color' | 'size' | 'type' | 'value'
  > {
  /** The value reported by `RadioGroup`'s change handler. */
  value?: string
  /** Accepted for MUI parity; ignored. */
  size?: 'small' | 'medium'
  /**
   * `color` is not destructured, so it falls through to the DOM as an unknown
   * attribute; MUI's `Radio` uses the same prop name for the same purpose.
   */
}

/**
 * Lets a nested `Radio` read its checked state and `name` from the group, which
 * is what makes `<RadioGroup><FormControlLabel control={<Radio />} /></RadioGroup>`
 * behave like MUI's.
 *
 * Its own module so a consumer can import it without pulling in `RadioGroup`
 * (and vice versa) — `RadioGroup`, `Radio` and `FormControlLabel` would
 * otherwise form an import cycle whose default export is `undefined` depending
 * on which module the bundler evaluates first.
 */
const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(
  null,
)

export default RadioGroupContext

/** `null` when the radio is used outside a group. */
export function useRadioGroup(): RadioGroupContextValue | null {
  return React.useContext(RadioGroupContext)
}
