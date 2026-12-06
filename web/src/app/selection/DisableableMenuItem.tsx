import React from 'react'

export interface DisableableMenuItemFields {
  value: string
  label?: string
  disabled: boolean
  disabledMessage: string
}

export function sortDisableableMenuItems(
  a: DisableableMenuItemFields,
  b: DisableableMenuItemFields,
): number {
  if (a.disabled === b.disabled) {
    return 0
  }
  return a.disabled ? 1 : -1
}

/**
 * One option for a destination-type select.
 *
 * A native `<option>` inside `ui/Select`: `disabled` gives the same
 * greyed-out, non-selectable row MUI's `MenuItem disabled` did, and the
 * disabled reason moves to a `title` since a native `<option>` cannot host a
 * tooltip (MUI wrapped the row in a `<span>` for the same reason).
 */
export const renderMenuItem = (
  fields: DisableableMenuItemFields,
): JSX.Element => {
  const { value, label, disabled, disabledMessage } = fields

  return (
    <option
      key={value}
      value={value}
      disabled={disabled}
      title={disabled ? disabledMessage : undefined}
    >
      {label ?? value}
    </option>
  )
}
