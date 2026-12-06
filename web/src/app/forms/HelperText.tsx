import React from 'react'
import AppLink from '../util/AppLink'

export type HelperTextProps = {
  hint?: string
  hintURL?: string
  error?: string
  errorURL?: string
  maxLength?: number
  value?: string
}

/** HelperText is a component that displays a hint or error message.
 *
 * It is intended to be used as the `helperText` prop of a TextField (or other MUI form components).
 */
export function HelperText(props: HelperTextProps): React.ReactNode {
  let content
  if (props.error) {
    const isMultiLine = props.error.includes('\n')
    let msg: React.ReactNode = props.error.replace(/^./, (str) =>
      str.toUpperCase(),
    )
    if (isMultiLine) {
      msg = <span className='font-mono whitespace-pre-wrap'>{msg}</span>
    }
    content = props.errorURL ? (
      <AppLink data-cy='error-help-link' newTab to={props.errorURL}>
        {msg}
      </AppLink>
    ) : (
      msg
    )
  } else {
    content = props.hintURL ? (
      <AppLink data-cy='hint-help-link' newTab to={props.hintURL}>
        {props.hint}
      </AppLink>
    ) : (
      props.hint
    )
  }

  if (props.maxLength) {
    return (
      <span className='flex items-baseline justify-between gap-3'>
        <span className='text-xs text-ink-faint'>{content}</span>
        <span className='shrink-0 text-right text-xs text-ink-faint'>
          {props.value?.length || 0}/{props.maxLength}
        </span>
      </span>
    )
  }

  return <span className='text-xs text-ink-faint'>{content}</span>
}
