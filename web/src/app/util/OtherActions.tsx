import React, { useRef, useState } from 'react'
import IconButton from '@mui/material/IconButton'
import { MoreHoriz as OptionsIcon } from '@mui/icons-material'
import Hidden from '@mui/material/Hidden'
import OtherActionsDesktop, { OtherAction } from './OtherActionsDesktop'
import OtherActionsMobile from './OtherActionsMobile'

type Cancelable = (() => void) & { cancel: () => void }

const cancelable = (fn: () => void): Cancelable => {
  let callback = fn
  const callable = (() => {
    callback()
  }) as Cancelable
  callable.cancel = () => {
    callback = () => {}
  }
  return callable
}

type OtherActionsProps = {
  color?: string
  IconComponent?: React.ElementType
  actions: OtherAction[]
  placement?: 'left' | 'right'
  disabled?: boolean
}

export default function OtherActions({
  color,
  IconComponent = OptionsIcon,
  actions,
  placement = 'left',
  disabled,
}: OtherActionsProps): React.ReactElement {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const onClose = cancelable(() => setAnchorEl(null))
  const ref = useRef<HTMLButtonElement>(null)

  return (
    <React.Fragment>
      <IconButton
        aria-label='Other Actions'
        data-cy='other-actions'
        aria-expanded={Boolean(anchorEl)}
        color='secondary'
        disabled={disabled}
        onClick={(e) => {
          onClose.cancel()
          setAnchorEl(e.currentTarget)
        }}
        ref={ref}
      >
        <IconComponent style={{ color }} />
      </IconButton>
      <Hidden mdDown>
        <OtherActionsDesktop
          isOpen={Boolean(anchorEl)}
          onClose={onClose}
          actions={actions}
          anchorEl={anchorEl}
          placement={placement}
        />
      </Hidden>
      <Hidden mdUp>
        <OtherActionsMobile
          isOpen={Boolean(anchorEl)}
          onClose={onClose}
          actions={actions}
        />
      </Hidden>
    </React.Fragment>
  )
}
