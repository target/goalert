import React from 'react'
import { cx } from '../../ui/util'
import Tooltip from '../../ui/Tooltip'
import {
  Add as AddIcon,
  Delete,
  Webhook,
  Warning as WarningIcon,
} from '../generated'

/**
 * A delete (trash) glyph.
 *
 * `cursor-pointer` because it is used as a direct click target in table rows;
 * pass `className` to override size/colour.
 */
export function Trash(props: { className?: string }): React.JSX.Element {
  return (
    <Delete aria-hidden className={cx('cursor-pointer', props.className)} />
  )
}

export interface WarningProps {
  message: string
  placement?: 'top' | 'bottom' | 'left' | 'right'
}

/** Amber warning triangle, with an optional tooltip. */
export function Warning(props: WarningProps): React.JSX.Element {
  const { message, placement } = props

  const icon = (
    <WarningIcon
      aria-hidden
      className='text-warn'
      data-cy='warning-icon'
      title={message || undefined}
    />
  )

  if (!message) return icon

  return (
    <Tooltip placement={placement || 'right'} title={message}>
      <WarningIcon aria-hidden className='text-warn' data-cy='warning-icon' />
    </Tooltip>
  )
}

export function Add(props: { className?: string }): React.JSX.Element {
  return <AddIcon aria-hidden className={props.className} />
}

/**
 * The webhook glyph in the current text colour.
 *
 * `text-ink` follows the theme tokens, so there is no dark-mode branch (the
 * old MUI version needed `useTheme()` to pick black or white).
 */
export function WebhookBW(): React.JSX.Element {
  return <Webhook aria-hidden className='text-ink' />
}
