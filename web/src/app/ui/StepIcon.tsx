import React from 'react'
import { Check, Close } from '../icons'
import { cx } from './util'

export type StepIconStatus = 'active' | 'complete' | 'error' | 'blocked'

export interface StepIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The marker's content. A string is rendered as-is (the wizard uses numbers). */
  icon?: React.ReactNode
  /**
   * Forces a marker style. Derived from the other props when omitted:
   * `completed` -> `complete`, otherwise `active`.
   */
  status?: StepIconStatus
  /** Accepted for MUI parity; implies `status='complete'`. */
  completed?: boolean
}

const CONTAINER_CLASSES: Record<StepIconStatus, string> = {
  active: 'border-brand bg-brand text-white',
  complete: 'border-ok bg-ok text-white',
  error: 'border-err bg-err-soft text-err',
  blocked: 'border-line-strong bg-surface text-ink-faint',
}

function resolveStatus(
  status: StepIconStatus | undefined,
  completed: boolean | undefined,
): StepIconStatus {
  if (status) return status
  if (completed) return 'complete'
  return 'active'
}

/**
 * The glyph shown when no explicit `icon` was passed.
 *
 * Defined above `StepIcon` so the file reads top-down.
 */
function Marker(props: { status: StepIconStatus }): React.ReactElement {
  const status = props.status

  if (status === 'complete') return <Check className='h-3.5 w-3.5' />
  if (status === 'error') return <Close className='h-3.5 w-3.5' />
  if (status === 'blocked') return <span aria-hidden>–</span>
  return <span aria-hidden>•</span>
}

/**
 * A step marker for a stepper-shaped form: a numbered circle while the step is
 * current, a check when it is done, an error glyph when it failed.
 *
 * The wizard renders one per section heading, so the marker is small enough to
 * sit inline with a heading and carries its own 20px box.
 */
export default function StepIcon(props: StepIconProps): React.ReactElement {
  const { icon, status, completed, className, children, ...rest } = props

  const resolved = resolveStatus(status, completed)
  const hasIcon = icon !== undefined && icon !== null && icon !== ''

  return (
    <span
      {...rest}
      className={cx(
        'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
        CONTAINER_CLASSES[resolved],
        className,
      )}
    >
      {hasIcon ? <span>{icon}</span> : <Marker status={resolved} />}
      {children}
    </span>
  )
}
