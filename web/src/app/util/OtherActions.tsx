import React, { useState } from 'react'
import p from 'prop-types'
import { IconButton } from '../ui'
import { MoreHoriz as OptionsIcon } from '../icons'
import { useIsWidthDown } from '../ui/useWidth'
import OtherActionsDesktop from './OtherActionsDesktop'
import OtherActionsMobile from './OtherActionsMobile'

export interface OtherAction {
  label: string
  onClick: () => void
  disabled?: boolean
  tooltip?: string
}

export interface OtherActionsProps {
  actions: OtherAction[]
  color?: string
  IconComponent?: React.ElementType
  placement?: 'left' | 'right'
  disabled?: boolean
}

/*
 * The app bar's "Other Actions" trigger plus its menu.
 *
 * Below `md` the actions come up as a bottom sheet; at `md` and up they come up
 * as an anchored dropdown. `useIsWidthDown` is the one place a JS breakpoint
 * hook is genuinely needed: the two panels are different widgets, and mounting
 * both would put two `role=menu` lists in the DOM at once (which breaks
 * `cy.get('ul[role=menu]')`).
 */
export default function OtherActions({
  color,
  IconComponent = OptionsIcon,
  actions,
  placement = 'left',
  disabled,
}: OtherActionsProps): React.JSX.Element {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)
  const isMobile = useIsWidthDown('md')

  return (
    <span className='inline-flex'>
      <span className='relative inline-flex'>
        <IconButton
          aria-expanded={Boolean(anchorEl)}
          aria-haspopup='menu'
          aria-label='Other Actions'
          data-cy='other-actions'
          disabled={disabled}
          onClick={(e): void => setAnchorEl(e.currentTarget)}
        >
          <IconComponent aria-hidden className={color} />
        </IconButton>

        {!isMobile && (
          <OtherActionsDesktop
            actions={actions}
            isOpen={Boolean(anchorEl)}
            onClose={(): void => setAnchorEl(null)}
            placement={placement}
          />
        )}
      </span>

      {isMobile && (
        <OtherActionsMobile
          actions={actions}
          isOpen={Boolean(anchorEl)}
          onClose={(): void => setAnchorEl(null)}
        />
      )}
    </span>
  )
}

OtherActions.propTypes = {
  actions: p.arrayOf(
    p.shape({
      label: p.string.isRequired,
      onClick: p.func.isRequired,
      disabled: p.bool,
      tooltip: p.string,
    }),
  ).isRequired,
  disabled: p.bool,
  color: p.string,
  IconComponent: p.elementType,
  placement: p.oneOf(['left', 'right']),
}
