import React from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Tooltip } from '@mui/material'

export type OtherAction = {
  label: string
  onClick: () => void
  disabled?: boolean
  tooltip?: string
}

type OtherActionsDesktopProps = {
  placement?: 'left' | 'right'
  anchorEl: HTMLElement | null
  isOpen: boolean
  actions?: OtherAction[]
  onClose?: () => void
}

export default function OtherActionsMenuDesktop({
  placement = 'left',
  anchorEl,
  isOpen,
  actions = [],
  onClose = () => {},
}: OtherActionsDesktopProps): React.ReactElement {
  const anchorDir = placement === 'left' ? 'right' : 'left'

  return (
    <Menu
      anchorEl={anchorEl}
      open={isOpen}
      onClose={onClose}
      PaperProps={{ style: { minWidth: '15em' } }}
      anchorOrigin={{ vertical: 'bottom', horizontal: anchorDir }}
      transformOrigin={{ vertical: 'top', horizontal: anchorDir }}
    >
      {actions.map((action, idx) => (
        <Tooltip key={idx} title={action.tooltip}>
          <div>
            <MenuItem
              onClick={() => {
                onClose()
                action.onClick()
              }}
              disabled={action.disabled}
            >
              {action.label}
            </MenuItem>
          </div>
        </Tooltip>
      ))}
    </Menu>
  )
}
