import React from 'react'
import { cx } from './util'

/**
 * `'primary'` is accepted as an alias for `'contained'`.
 *
 * MUI splits this across two props (`variant='contained'` + `color='primary'`),
 * and a fair amount of the app's call sites collapse the two into
 * `variant='primary'` when they mean "the filled, brand-colored button".
 * Treating it as an alias keeps those call sites working without adding a
 * second axis to the class lookup.
 */
export type ButtonVariant = 'primary' | 'contained' | 'outlined' | 'text'
export type ButtonColor =
  | 'primary'
  | 'secondary'
  | 'default'
  | 'error'
  | 'info'
  | 'success'
  | 'warning'
export type ButtonSize = 'small' | 'medium' | 'large'

export interface ButtonProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'type' | 'color' | 'size' | 'href'
  > {
  variant?: ButtonVariant
  color?: ButtonColor
  size?: ButtonSize
  /** Renders an `<a>` instead of a `<button>`. */
  href?: string
  /** Button `type`; defaults to `'button'`. */
  type?: 'button' | 'submit' | 'reset'
  /**
   * Anchor `target`, used with `href`. Named explicitly because
   * `ButtonHTMLAttributes` is the base and does not carry it.
   */
  target?: string
  fullWidth?: boolean
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'ga-btn-primary',
  contained: 'ga-btn-primary',
  outlined: 'ga-btn-outline',
  text: 'ga-btn-ghost',
}

/** Only the filled variants get an accent color; the others stay neutral. */
const COLOR_CLASSES: Partial<Record<ButtonColor, string>> = {
  error: 'ga-btn-danger',
}

/** True for both of the filled variants, which share `ga-btn-primary`. */
function isFilled(variant: ButtonVariant): boolean {
  return variant === 'contained' || variant === 'primary'
}

export default function Button(props: ButtonProps): React.ReactElement {
  const {
    variant = 'contained',
    color = 'primary',
    size = 'medium',
    disabled,
    fullWidth,
    startIcon,
    endIcon,
    href,
    type,
    target,
    className,
    children,
    ...rest
  } = props

  const classes = cx(
    'ga-btn',
    VARIANT_CLASSES[variant],
    isFilled(variant) ? COLOR_CLASSES[color] : undefined,
    size === 'small' && 'ga-btn-sm',
    fullWidth && 'w-full',
    className,
  )

  const inner: React.ReactElement[] = []
  if (startIcon) inner.push(<span key='start'>{startIcon}</span>)
  if (children !== undefined && children !== null)
    inner.push(<span key='label'>{children}</span>)
  if (endIcon) inner.push(<span key='end'>{endIcon}</span>)

  if (href !== undefined) {
    return (
      <a
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={href}
        target={target}
        className={classes}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : undefined}
      >
        {inner}
      </a>
    )
  }

  return (
    <button
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
      type={type ?? 'button'}
      className={classes}
      disabled={disabled}
    >
      {inner}
    </button>
  )
}
