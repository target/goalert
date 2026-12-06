import React from 'react'
import { cx } from './util'

export interface ListItemProps
  extends Omit<React.HTMLAttributes<HTMLLIElement>, 'color'> {
  alignItems?: 'flex-start' | 'center'
  dense?: boolean
  /** Marks the row as clickable. Implies the `onClick` keyboard handling. */
  button?: boolean
  disabled?: boolean
  divider?: boolean
  onClick?: React.MouseEventHandler<HTMLLIElement | HTMLSpanElement>
  /** Rendered pinned to the right edge of the row. */
  secondaryAction?: React.ReactNode
  /** MUI parity; accepted and forwarded to the underlying element. */
  disablePadding?: boolean
}

function SecondaryAction({
  children,
  dataCy,
}: {
  children: React.ReactNode
  /** Forwarded so a caller's `data-cy` lands on the action slot. */
  dataCy?: string
}): React.ReactElement | null {
  if (children === undefined || children === null) return null

  return (
    <span
      className='absolute right-4 top-1/2 -translate-y-1/2'
      data-cy={dataCy}
    >
      {children}
    </span>
  )
}

function rowClasses(
  opts: {
    alignItems: 'flex-start' | 'center'
    dense?: boolean
    divider?: boolean
    disabled?: boolean
    hasSecondaryAction: boolean
    clickable: boolean
    disablePadding?: boolean
  },
  className?: string,
): string {
  return cx(
    'ga-row',
    opts.divider && 'border-b border-line last:border-b-0',
    opts.dense && 'py-2',
    opts.alignItems === 'flex-start' ? 'items-start' : 'items-center',
    opts.clickable && 'cursor-pointer',
    opts.disabled && 'pointer-events-none opacity-50',
    opts.hasSecondaryAction && 'relative pr-14',
    opts.disablePadding && 'px-0',
    className,
  )
}

/**
 * A single row.
 *
 * Rows are plain `<li>` elements unless they are given `button` or
 * `onClick`, in which case they become focusable and Enter/Space activate
 * them, matching what MUI's `ListItem` does under the hood.
 *
 * Forwards its ref to the `<li>`, so callers that scroll a row into view (or
 * measure it) get the DOM node rather than a component instance.
 */
const ListItem = React.forwardRef<HTMLLIElement, ListItemProps>(
  function ListItem(props, ref): React.ReactElement {
    const {
      alignItems = 'center',
      dense,
      button,
      disabled,
      divider,
      onClick,
      secondaryAction,
      disablePadding,
      className,
      children,
      ...rest
    } = props

    const dataCy = (rest as { 'data-cy'?: string })['data-cy']

    const hasSecondaryAction =
      secondaryAction !== undefined && secondaryAction !== null
    const classes = rowClasses(
      {
        alignItems,
        dense,
        divider,
        disabled,
        hasSecondaryAction,
        clickable: Boolean(button || onClick),
        disablePadding,
      },
      className,
    )

    if (!button && !onClick) {
      return (
        <li {...rest} ref={ref} className={classes}>
          {children}
          <SecondaryAction dataCy={dataCy}>{secondaryAction}</SecondaryAction>
        </li>
      )
    }

    return (
      <li
        {...rest}
        ref={ref}
        role='menuitem'
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        onClick={(event): void => {
          onClick?.(event)
        }}
        onKeyDown={(event): void => {
          if (disabled) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            // Keyboard activation still goes through `onClick`, so a caller's
            // handler sees the same thing it would for a mouse click.
            onClick?.(event as unknown as React.MouseEvent<HTMLLIElement>)
          }
        }}
        className={classes}
      >
        {children}
        <SecondaryAction dataCy={dataCy}>{secondaryAction}</SecondaryAction>
      </li>
    )
  },
)

export default ListItem
