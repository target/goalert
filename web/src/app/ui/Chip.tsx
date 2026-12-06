import React from 'react'
import { Color, cx } from './util'
import { Close } from '../icons'

export interface ChipProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'> {
  label?: React.ReactNode
  onDelete?: (event: React.SyntheticEvent) => void
  deleteIcon?: React.ReactNode
  size?: 'small' | 'medium'
  color?: Color
  avatar?: React.ReactNode
  icon?: React.ReactNode
  clickable?: boolean
  onClick?: React.MouseEventHandler<HTMLElement>
  component?: React.ElementType
}

const SIZE_CLASSES: Record<string, string> = {
  small: 'px-1.5 py-0 text-[0.625rem]',
  medium: 'px-2 py-0.5 text-xs',
}

const COLOR_CLASSES: Partial<Record<Color, string>> = {
  primary: 'border-brand/40 bg-brand-soft text-brand',
  secondary: 'border-line bg-surface-2 text-ink-soft',
  error: 'border-err/40 bg-err-soft text-err',
  success: 'border-ok/40 bg-ok-soft text-ok',
  info: 'border-info/40 bg-info-soft text-info',
  warning: 'border-warn/40 bg-warn-soft text-warn',
}

export default function Chip(props: ChipProps): React.ReactElement {
  const {
    label,
    onDelete,
    deleteIcon,
    size = 'medium',
    color,
    avatar,
    icon,
    clickable,
    onClick,
    component,
    className,
    children,
    ...rest
  } = props

  const Component = component ?? (onClick || clickable ? 'button' : 'span')
  const interactive = Boolean(clickable || onClick)

  return (
    <Component
      {...rest}
      onClick={onClick}
      type={Component === 'button' ? 'button' : undefined}
      className={cx(
        'ga-chip',
        SIZE_CLASSES[size],
        color ? COLOR_CLASSES[color] : undefined,
        interactive && 'cursor-pointer hover:bg-surface-2',
        className,
      )}
    >
      {avatar && <span className='shrink-0'>{avatar}</span>}
      {icon && <span className='shrink-0'>{icon}</span>}
      {label !== undefined && label !== null && <span>{label}</span>}
      {children}
      {onDelete && (
        <button
          type='button'
          aria-label='Delete'
          onClick={(event): void => {
            event.stopPropagation()
            onDelete(event)
          }}
          className='-mr-1 ml-0.5 inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint hover:bg-line hover:text-ink'
        >
          {deleteIcon ?? <Close aria-hidden className='h-4 w-4' />}
        </button>
      )}
    </Component>
  )
}
