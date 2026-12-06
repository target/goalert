import React from 'react'
import { Button, IconButton } from '../ui'
import { Delete, Edit } from '../icons'

export type PageControlsProps = {
  /** Number of the current page. Used in the pagination message. */
  page: number
  /** Number of pages in total. Used in the pagination message. */
  totalPageCount: number
  /** If the current page is the first page. */
  isFirstPage?: boolean
  /** If the current page is the last page. */
  isLastPage?: boolean
  /** Click handler for back button. */
  onBack?: () => void
  /** Click handler for next button. */
  onNext?: () => void

  // Optional edit handler
  onEdit?: () => void
  // Optional edit tooltip
  editTooltip?: string
  // Optional delete handler
  onDelete?: () => void
  // Optional delete tooltip
  deleteTooltip?: string
  // Optional delete button enabled/disabled state
  isDeleteEnabled?: boolean

  /* If true, the back and next buttons will be hidden on mobile. */
  hideBackNextOnMobile?: boolean
  /* If true, the edit and delete buttons will be hidden on mobile. */
  hideEditDeleteOnMobile?: boolean
  /* If true, the pagination message will be hidden on mobile. */
  hideMessageOnMobile?: boolean
}

/**
 * Pagination controls: a page indicator plus back/next buttons.
 *
 * The controls wrap — and the page indicator drops to its own line — rather
 * than overflowing at narrow widths.
 */
export default function PageControls(
  props: PageControlsProps,
): React.ReactNode {
  const { page, totalPageCount, isFirstPage, isLastPage, onBack, onNext } =
    props
  const hideBackNext = props.hideBackNextOnMobile
  const hideEditDelete = props.hideEditDeleteOnMobile
  const showMessage = props.hideMessageOnMobile !== true

  return (
    <div className='flex flex-wrap items-center justify-between gap-2 py-2'>
      {showMessage && (
        <span className='text-sm text-ink-soft'>
          Page {page} of {totalPageCount}
        </span>
      )}

      <div className='flex flex-wrap items-center gap-2'>
        {onBack && (
          <Button
            variant='outlined'
            size='small'
            disabled={isFirstPage}
            onClick={onBack}
            data-cy='back-button'
            className={hideBackNext ? 'hidden sm:inline-flex' : undefined}
          >
            Back
          </Button>
        )}
        {onNext && (
          <Button
            variant='outlined'
            size='small'
            disabled={isLastPage}
            onClick={onNext}
            data-cy='next-button'
            className={hideBackNext ? 'hidden sm:inline-flex' : undefined}
          >
            Next
          </Button>
        )}
      </div>

      <span className='flex items-center gap-1'>
        {props.onEdit && (
          <IconButton
            title={props.editTooltip ?? 'Edit'}
            onClick={props.onEdit}
            className={hideEditDelete ? 'hidden sm:inline-flex' : undefined}
          >
            <Edit />
          </IconButton>
        )}
        {props.onDelete && (
          <IconButton
            title={props.deleteTooltip ?? 'Delete'}
            onClick={props.onDelete}
            disabled={props.isDeleteEnabled === false}
            className={hideEditDelete ? 'hidden sm:inline-flex' : undefined}
          >
            <Delete />
          </IconButton>
        )}
      </span>
    </div>
  )
}
