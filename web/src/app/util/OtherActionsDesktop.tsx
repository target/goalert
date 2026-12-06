import React from 'react'
import p from 'prop-types'
import { Menu, MenuItem, Tooltip } from '../ui'

export interface OtherAction {
  label: string
  onClick: () => void
  disabled?: boolean
  tooltip?: string
}

interface OtherActionsMenuProps {
  actions?: OtherAction[]
  /** Accepted for MUI parity; `ui/Menu` anchors to its own wrapper. */
  anchorEl?: Element | null
  isOpen: boolean
  onClose?: () => void
  placement?: 'left' | 'right'
}

/*
 * The `md`-and-up dropdown variant of `OtherActions`.
 *
 * `ui/Menu` positions itself against its own wrapper (there is no portal and no
 * popper), so the trigger and the menu must live in the same relative parent.
 * `OtherActions` supplies that parent.
 */
export default function OtherActionsDesktop({
  actions = [],
  isOpen,
  onClose = (): void => {},
}: OtherActionsMenuProps): React.JSX.Element {
  return (
    <Menu
      className='top-full right-0 mt-1 left-auto'
      onClose={onClose}
      open={isOpen}
    >
      {actions.map((o, idx) => (
        <li className='list-none' key={idx}>
          {/*
            The tooltip wraps the item in its own element so it still works
            when the menu item is disabled.
          */}
          <Tooltip title={o.tooltip}>
            <MenuItem
              disabled={o.disabled}
              onClick={(): void => {
                onClose()
                o.onClick()
              }}
            >
              {o.label}
            </MenuItem>
          </Tooltip>
        </li>
      ))}
    </Menu>
  )
}

OtherActionsDesktop.propTypes = {
  anchorEl: p.object,
  isOpen: p.bool,
  onClose: p.func,

  actions: p.arrayOf(
    p.shape({
      label: p.string.isRequired,
      onClick: p.func.isRequired,
      disabled: p.bool,
      tooltip: p.string,
    }),
  ),

  placement: p.oneOf(['left', 'right']),
}
