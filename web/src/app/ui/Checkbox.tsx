import React from 'react'
import { Color, cx } from './util'

export interface CheckboxProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'size' | 'color'
  > {
  /** Renders a labelled row instead of a bare control. */
  label?: React.ReactNode
  color?: Color
  size?: 'small' | 'medium'
  checked?: boolean
  defaultChecked?: boolean
  /** The tri-state indicator; requires a `ref` to reach the underlying input. */
  indeterminate?: boolean
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

const COLOR_CLASSES: Partial<Record<Color, string>> = {
  primary: 'peer-checked:border-brand peer-checked:bg-brand',
  secondary: 'peer-checked:border-ink-soft peer-checked:bg-ink-soft',
  default: 'peer-checked:border-ink-soft peer-checked:bg-ink-soft',
  error: 'peer-checked:border-err peer-checked:bg-err',
  success: 'peer-checked:border-ok peer-checked:bg-ok',
  info: 'peer-checked:border-info peer-checked:bg-info',
  warning: 'peer-checked:border-warn peer-checked:bg-warn',
}

const BOX_CLASSES: Record<string, string> = {
  small: 'h-4 w-4',
  medium: 'h-5 w-5',
}

/**
 * A real checkbox whose box is painted by a styled sibling, so form
 * semantics, keyboard handling and label association all keep working.
 *
 * The input is a 44px tap target with `appearance-none`; the visible box is a
 * `peer-checked:`-styled absolutely-positioned sibling.
 */
export default function Checkbox(props: CheckboxProps): React.ReactElement {
  const {
    label,
    color = 'primary',
    size = 'medium',
    checked,
    defaultChecked,
    disabled,
    indeterminate,
    className,
    onChange,
    ...rest
  } = props

  const inputRef = React.useRef<HTMLInputElement>(null)
  // `indeterminate` is a DOM property rather than an attribute, so it has to be
  // set imperatively.
  React.useEffect((): void => {
    if (inputRef.current) inputRef.current.indeterminate = !!indeterminate
  }, [indeterminate])

  const control: React.ReactElement = (
    <span className='relative inline-grid h-11 w-11 shrink-0 place-items-center'>
      <input
        {...rest}
        ref={inputRef}
        type='checkbox'
        checked={checked}
        defaultChecked={defaultChecked}
        disabled={disabled}
        onChange={onChange}
        className={cx(
          'peer col-start-1 row-start-1 h-11 w-11 cursor-pointer appearance-none',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
      />
      <span
        aria-hidden
        className={cx(
          'pointer-events-none col-start-1 row-start-1 rounded border-2 border-line-strong bg-surface transition-colors',
          COLOR_CLASSES[color],
          BOX_CLASSES[size],
          // A partially-checked box shows a dash instead of a tick.
          indeterminate &&
            'relative after:absolute after:top-1/2 after:left-1/2 after:h-0.5 after:w-2 after:-translate-x-1/2 after:-translate-y-1/2 after:bg-ink after:content-[""] peer-checked:after:bg-white',
        )}
      />
    </span>
  )

  if (label === undefined || label === null) {
    return <span className={cx('inline-flex', className)}>{control}</span>
  }

  return (
    <label
      className={cx(
        'inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      {control}
      <span>{label}</span>
    </label>
  )
}
