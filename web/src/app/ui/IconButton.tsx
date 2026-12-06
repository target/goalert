import React from 'react'
import { Color, cx } from './util'

export interface IconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  edge?: 'start' | 'end' | false
  color?: Color
  size?: 'small' | 'medium'
  'aria-label'?: string
  title?: string
  /** Forwarded to the button (Cypress hooks live here). */
  'data-cy'?: string
}

const EDGE_CLASSES: Record<string, string> = {
  start: '-ml-2',
  end: '-mr-2',
}

const SIZE_CLASSES: Record<string, string> = {
  small: 'h-9 w-9',
  medium: 'h-11 w-11',
}

const COLOR_CLASSES: Partial<Record<Color, string>> = {
  error: 'text-err',
  primary: 'text-brand',
}

export default function IconButton(props: IconButtonProps): React.ReactElement {
  const {
    edge,
    color,
    size = 'medium',
    disabled,
    className,
    children,
    ...rest
  } = props

  return (
    <button
      {...rest}
      type='button'
      disabled={disabled}
      className={cx(
        'ga-icon-btn',
        SIZE_CLASSES[size],
        color ? COLOR_CLASSES[color] : undefined,
        edge ? EDGE_CLASSES[edge] : undefined,
        className,
      )}
    >
      {children}
    </button>
  )
}
