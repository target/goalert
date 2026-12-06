import React from 'react'
import { Color, cx } from './util'

export interface SwitchProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'size' | 'color'
  > {
  /** Renders a labelled row instead of a bare control. */
  label?: React.ReactNode
  /** Placement of `label` relative to the switch. */
  labelPlacement?: 'end' | 'start' | 'top' | 'bottom'
  color?: Color
  size?: 'small' | 'medium'
  checked?: boolean
  defaultChecked?: boolean
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

const COLOR_CLASSES: Partial<Record<Color, string>> = {
  primary: 'peer-checked:bg-brand',
  secondary: 'peer-checked:bg-ink-soft',
  default: 'peer-checked:bg-ink-soft',
  error: 'peer-checked:bg-err',
  success: 'peer-checked:bg-ok',
  info: 'peer-checked:bg-info',
  warning: 'peer-checked:bg-warn',
}

const TRACK_CLASSES: Record<string, string> = {
  small: 'h-4 w-8',
  medium: 'h-6 w-11',
}

const KNOB_CLASSES: Record<string, string> = {
  small: 'h-3 w-3 peer-checked:translate-x-4',
  medium: 'h-5 w-5 peer-checked:translate-x-5',
}

/**
 * `<input type='checkbox' role='switch'>` with a painted track and knob.
 *
 * The input stays a real checkbox at 44px tall so accessibility and form
 * semantics survive; only its appearance is replaced.
 */
export default function Switch(props: SwitchProps): React.ReactElement {
  const {
    label,
    labelPlacement = 'end',
    color = 'primary',
    size = 'medium',
    checked,
    defaultChecked,
    disabled,
    className,
    onChange,
    ...rest
  } = props

  const control: React.ReactElement = (
    <span
      className={cx(
        'relative inline-flex shrink-0 items-center',
        TRACK_CLASSES[size],
      )}
    >
      <input
        {...rest}
        type='checkbox'
        role='switch'
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onChange={onChange}
        className={cx(
          'peer absolute inset-0 h-full w-full cursor-pointer appearance-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
      />
      <span
        aria-hidden
        className={cx(
          'pointer-events-none absolute inset-0 rounded-full bg-line-strong transition-colors',
          COLOR_CLASSES[color],
        )}
      />
      <span
        aria-hidden
        className={cx(
          'pointer-events-none absolute left-0.5 top-1/2 -translate-y-1/2 rounded-full bg-surface shadow transition-transform',
          KNOB_CLASSES[size],
        )}
      />
    </span>
  )

  if (label === undefined || label === null) {
    return <span className={cx('inline-flex', className)}>{control}</span>
  }

  const vertical = labelPlacement === 'top' || labelPlacement === 'bottom'
  const labelFirst = labelPlacement === 'start' || labelPlacement === 'top'

  return (
    <label
      className={cx(
        'inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink',
        vertical && 'flex-col items-start gap-1',
        labelFirst && 'flex-col-reverse items-start gap-1',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      {control}
      <span>{label}</span>
    </label>
  )
}
