import React from 'react'
import TextField, { TextFieldProps } from './TextField'

export type SelectProps = Omit<TextFieldProps, 'select' | 'multiline' | 'type'>

/**
 * Native `<select>` in `.ga-input` clothing.
 *
 * A real select rather than a portal popover: it is the mobile-friendly
 * choice and needs no positioning logic.
 */
export default function Select(props: SelectProps): React.ReactElement {
  const { children, ...rest } = props

  return (
    <TextField {...rest} select>
      {children}
    </TextField>
  )
}
