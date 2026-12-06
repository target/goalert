import React from 'react'
import p from 'prop-types'
import { List, ListItem, ListItemText } from '../ui'
import type { OtherAction } from './OtherActions'

interface OtherActionsMobileProps {
  actions?: OtherAction[]
  isOpen: boolean
  onClose: () => void
}

/*
 * The `md`-and-down variant of `OtherActions`: the actions come up as a bottom
 * sheet instead of a dropdown.
 *
 * `role=menu`/`role=menuitem` and `data-cy=mobile-actions` are kept so the
 * shared Cypress `menu.ts` helper works against both breakpoints.
 */
export default function OtherActionsMobile({
  actions = [],
  isOpen,
  onClose,
}: OtherActionsMobileProps): React.JSX.Element | null {
  if (!isOpen) return null

  return (
    <div className='fixed inset-0 z-50 flex flex-col justify-end'>
      <button
        aria-label='Close actions'
        className='absolute inset-0 bg-ink/40'
        onClick={onClose}
        type='button'
      />
      <List
        className='relative rounded-t-2xl bg-surface pb-[env(safe-area-inset-bottom)]'
        data-cy='mobile-actions'
        role='menu'
      >
        {actions.map((o, idx) => (
          <ListItem
            button
            className='min-h-12 rounded-none'
            disabled={o.disabled}
            divider={idx < actions.length - 1}
            key={idx}
            onClick={(): void => {
              onClose()
              o.onClick()
            }}
            role='menuitem'
          >
            <ListItemText primary={o.label} />
          </ListItem>
        ))}
      </List>
    </div>
  )
}

OtherActionsMobile.propTypes = {
  onClose: p.func,
  isOpen: p.bool,
  actions: p.arrayOf(
    p.shape({
      label: p.string.isRequired,
      onClick: p.func.isRequired,
    }),
  ),
}
