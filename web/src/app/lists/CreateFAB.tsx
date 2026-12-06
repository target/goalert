import React from 'react'
import { Button, Tooltip } from '../ui'
import { Add } from '../icons'

export type CreateFABProps = {
  onClick?: () => void
  /**
   * Tooltip/aria-label for the button.
   *
   * `title` is accepted as an alias: the original MUI `Fab` forwarded
   * `title` to the DOM, so several call sites still pass it under that name.
   */
  tooltip?: string
  title?: string
}

/**
 * The floating action button used to create new items on list pages.
 *
 * Pinned to the bottom-right of the viewport with a 44px tap target.
 */
export default function CreateFAB(props: CreateFABProps): React.ReactNode {
  const label = props.tooltip ?? props.title

  return (
    <div
      className='fixed right-6 bottom-6 z-40'
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <Tooltip title={label} placement='top'>
        <Button
          variant='contained'
          color='primary'
          onClick={props.onClick}
          data-cy='page-fab'
          aria-label={label}
          className='min-h-14 rounded-full pr-5 pl-4 shadow-lg'
          startIcon={<Add />}
        >
          Create New
        </Button>
      </Tooltip>
    </div>
  )
}
