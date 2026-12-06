/*
 * Status colors.
 *
 * Returns the values of the `--color-ok`/`-warn`/`-err` tokens (so they can be
 * interpolated into inline styles) plus the matching Tailwind class names for
 * callers that would rather use `className`. No MUI theme required.
 */

export type StatusColors = {
  /** e.g. `'var(--color-ok)'` — usable directly in an inline style. */
  ok: string
  warn: string
  err: string

  /** Tailwind text-color classes for the same tokens. */
  okClass: string
  warnClass: string
  errClass: string

  /** Tailwind border-color classes for the same tokens. */
  okBorderClass: string
  warnBorderClass: string
  errBorderClass: string

  /** `3px solid var(--color-ok)` etc, for `border-left` inline styles. */
  okBorder: string
  warnBorder: string
  errBorder: string
}

export const statusColors: StatusColors = {
  ok: 'var(--color-ok)',
  warn: 'var(--color-warn)',
  err: 'var(--color-err)',

  okClass: 'text-ok',
  warnClass: 'text-warn',
  errClass: 'text-err',

  okBorderClass: 'border-ok',
  warnBorderClass: 'border-warn',
  errBorderClass: 'border-err',

  okBorder: '3px solid var(--color-ok)',
  warnBorder: '3px solid var(--color-warn)',
  errBorder: '3px solid var(--color-err)',
}

/**
 * `'ok' | 'warn' | 'err'` (or anything else) -> a value for a colored
 * `border-left` inline style.
 */
export function statusBorder(status?: string): string {
  switch (status) {
    case 'ok':
      return statusColors.okBorder
    case 'warn':
      return statusColors.warnBorder
    case 'err':
      return statusColors.errBorder
    default:
      return '3px solid transparent'
  }
}

export default function useStatusColors(): StatusColors {
  return statusColors
}
