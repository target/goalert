import React from 'react'
import { RadioProps, useRadioGroup } from './RadioGroupContext'
import { cx } from './util'

/**
 * A radio input.
 *
 * Inside a `RadioGroup` its `name` comes from the group's context; the group's
 * `checked`/`disabled`/`onChange` are injected by `FormControlLabel`, which
 * owns the cloning. Standalone it is a plain controlled input.
 */
export default function Radio(props: RadioProps): React.ReactElement {
  const group = useRadioGroup()
  // `size` would collide with the native input's numeric `size` attribute.
  const { size: _size, ...rest } = props

  const groupProps: RadioProps =
    group && group.name !== undefined ? { name: group.name } : {}

  return (
    <span className='relative inline-grid h-11 w-11 shrink-0 place-items-center'>
      <input
        {...rest}
        {...(groupProps as React.InputHTMLAttributes<HTMLInputElement>)}
        type='radio'
        className='peer col-start-1 row-start-1 h-11 w-11 cursor-pointer appearance-none disabled:cursor-not-allowed'
      />
      <span
        aria-hidden
        className={cx(
          'pointer-events-none col-start-1 row-start-1 h-5 w-5 rounded-full border-2 border-line-strong bg-surface transition-colors',
          'peer-checked:border-[0.34rem] peer-checked:border-brand peer-disabled:border-line-strong',
        )}
      />
    </span>
  )
}
