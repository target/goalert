import React from 'react'
import { cx } from './util'

export type AlertSeverity = 'error' | 'warning' | 'info' | 'success'
export type AlertVariant = 'filled' | 'outlined' | 'standard'

export interface AlertProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  severity?: AlertSeverity
  /** `standard` is the soft-background variant. */
  variant?: AlertVariant
  title?: React.ReactNode
  onClose?: (event: React.SyntheticEvent) => void
  icon?: React.ReactNode
  /** Rendered on the trailing edge, e.g. an action button. */
  action?: React.ReactNode
}

const FILLED: Record<AlertSeverity, string> = {
  error: 'bg-err text-white',
  warning: 'bg-warn text-white',
  info: 'bg-info text-white',
  success: 'bg-ok text-white',
}

const SOFT: Record<AlertSeverity, string> = {
  error: 'bg-err-soft text-err',
  warning: 'bg-warn-soft text-warn',
  info: 'bg-info-soft text-info',
  success: 'bg-ok-soft text-ok',
}

const OUTLINED: Record<AlertSeverity, string> = {
  error: 'border-err/50 bg-surface text-err',
  warning: 'border-warn/50 bg-surface text-warn',
  info: 'border-info/50 bg-surface text-info',
  success: 'border-ok/50 bg-surface text-ok',
}

/** Inline status message. */
export default function Alert(props: AlertProps): React.ReactElement {
  const {
    severity = 'info',
    variant = 'standard',
    title,
    onClose,
    icon,
    action,
    className,
    children,
    ...rest
  } = props

  const palette =
    variant === 'filled'
      ? FILLED[severity]
      : variant === 'outlined'
        ? OUTLINED[severity]
        : SOFT[severity]

  return (
    <div
      {...rest}
      role='alert'
      className={cx(
        'flex items-start gap-3 rounded-lg border border-transparent px-4 py-3 text-sm',
        palette,
        className,
      )}
    >
      {icon && <span className='mt-0.5 shrink-0'>{icon}</span>}
      <div className='min-w-0 flex-1'>
        {title !== undefined && title !== null && (
          <div className='font-semibold'>{title}</div>
        )}
        {children !== undefined && children !== null && <div>{children}</div>}
      </div>
      {action && <span className='shrink-0'>{action}</span>}
      {onClose && (
        <button
          type='button'
          aria-label='Close'
          onClick={onClose}
          className='-mr-1 shrink-0 cursor-pointer rounded p-1 text-current opacity-70 hover:opacity-100'
        >
          ×
        </button>
      )}
    </div>
  )
}

/** Bold heading for an alert. MUI exports this alongside `Alert`. */
export function AlertTitle(
  props: React.HTMLAttributes<HTMLDivElement>,
): React.ReactElement {
  const { className, children, ...rest } = props

  return (
    <div {...rest} className={cx('font-semibold', className)}>
      {children}
    </div>
  )
}
