import React from 'react'
import { cx } from './util'

export interface MenuItemProps extends React.HTMLAttributes<HTMLLIElement> {
  divider?: boolean
  selected?: boolean
  disabled?: boolean
  component?: React.ElementType
  /**
   * The form value of the option, forwarded as `value` so it lands on a
   * native `<option>` (or `input`) when `component` is one.
   */
  value?: string | number
}

/** One option in a `Menu`. Never shorter than a 44px tap target. */
export default function MenuItem(props: MenuItemProps): React.ReactElement {
  const {
    divider,
    selected,
    disabled,
    component,
    value,
    className,
    children,
    onClick,
    ...rest
  } = props

  const Component = component ?? 'li'
  const forwarded = rest as Record<string, unknown>

  return (
    <Component
      {...forwarded}
      value={value}
      onClick={onClick}
      className={cx(
        'flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-ink no-underline',
        'hover:bg-surface-2',
        selected && 'bg-surface-2 font-medium',
        disabled && 'pointer-events-none opacity-50',
        divider && 'border-b border-line last:border-b-0',
        className,
      )}
    >
      {children}
    </Component>
  )
}
