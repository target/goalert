import React from 'react'
import { cx } from './util'

export interface ListItemButtonProps extends React.HTMLAttributes<HTMLElement> {
  /** Renders an `<a>` instead of a `<button>`. */
  href?: string
  component?: React.ElementType
  /** Passed through to `component` (e.g. `to` for an app router link). */
  [key: string]: unknown
  dense?: boolean
  disabled?: boolean
  selected?: boolean
  /** MUI parity; accepted and forwarded. */
  newTab?: boolean
}

/**
 * The clickable body of a list row: a real `<button>`/`<a>` that fills the
 * row, so keyboard and screen-reader behaviour come for free.
 */
export default function ListItemButton(
  props: ListItemButtonProps,
): React.ReactElement {
  const {
    href,
    component,
    dense,
    disabled,
    selected,
    className,
    children,
    onClick,
    ...rest
  } = props

  const classes = cx(
    'flex w-full min-h-11 items-center gap-3 px-4 py-2 text-left',
    'transition-colors hover:bg-surface-2',
    selected && 'bg-surface-2 font-medium',
    disabled && 'pointer-events-none opacity-50',
    dense && 'py-1.5',
    className,
  )

  const Component = component ?? (href !== undefined ? 'a' : 'button')

  if (Component === 'button') {
    return (
      <button
        {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        type='button'
        disabled={disabled}
        onClick={onClick}
        className={classes}
      >
        {children}
      </button>
    )
  }

  return (
    <Component {...rest} href={href} onClick={onClick} className={classes}>
      {children}
    </Component>
  )
}
