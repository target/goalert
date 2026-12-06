import React from 'react'
import RadioGroupContext, {
  RadioGroupContextValue,
  useRadioGroup,
} from './RadioGroupContext'
import { cx } from './util'

export { useRadioGroup }

export interface RadioGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value?: string
  defaultValue?: string
  /** Accepted for MUI parity; the radios pick the name up from context. */
  name?: string
  /** Lays the options out in a wrapping row instead of a column. */
  row?: boolean
  /** Accepted for MUI parity; pushed down to every option. */
  disabled?: boolean
  /** MUI's handler receives the radio's `event.target.value` as a string. */
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
}

/**
 * A `<div role='radiogroup'>` of `Radio`s that share one `name`.
 *
 * Controlled (`value` + `onChange`) and uncontrolled (`defaultValue`) both
 * work. Each child `Radio` gets the group's `name` and `checked` through
 * context, so call sites can keep writing `<Radio />`.
 */
export default function RadioGroup(props: RadioGroupProps): React.ReactElement {
  const {
    value,
    defaultValue,
    name,
    row,
    disabled,
    onChange,
    className,
    children,
    ...rest
  } = props

  const isControlled = value !== undefined
  const [uncontrolled, setUncontrolled] = React.useState<string | undefined>(
    defaultValue,
  )
  const current = isControlled ? value : uncontrolled

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    if (!isControlled) setUncontrolled(event.target.value)
    onChange?.(event)
  }

  const context = React.useMemo<RadioGroupContextValue>(
    () => ({
      value: current,
      name,
      onChange: handleChange,
      disabled: !!disabled,
    }),
    [current, name, onChange, disabled],
  )

  return (
    <RadioGroupContext.Provider value={context}>
      <div
        {...rest}
        role='radiogroup'
        className={cx(
          'flex flex-col items-start',
          row && 'flex-row flex-wrap items-center gap-x-1',
          className,
        )}
      >
        {children}
      </div>
    </RadioGroupContext.Provider>
  )
}
