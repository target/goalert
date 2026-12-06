import React, { useEffect } from 'react'
import { Card, IconButton, Spinner, cx } from '../ui'
import { Add, ChevronLeft, ChevronRight } from '../icons'
import CreateFAB from './CreateFAB'
import { useIsWidthDown } from '../util/useWidth'
import { usePages } from '../util/pagination'
import { useURLKey } from '../actions'

export type ListPageControlsProps = {
  className?: string

  /**
   * The cursor of the next page, or `null` when the list is exhausted. Drives
   * the `usePages` back/next machinery, so a list that knows it is on the last
   * page passes `null` rather than leaving this `undefined`.
   */
  nextCursor?: string | null | undefined
  /** Commits a cursor chosen by back/next (or by the reset-on-navigation effect). */
  onCursorChange?: (cursor: string) => void

  loading?: boolean

  slots: {
    list: React.ReactNode
    search?: React.ReactNode
  }

  // ignored unless onCreateClick is provided
  createLabel?: string

  /** The create action; when absent, no create button or FAB is rendered. */
  onCreateClick?: () => void

  /**
   * Legacy alias for `createLabel`/`onCreateClick`, kept so MUI-style call
   * sites keep compiling. Both names are accepted; `createLabel` wins when a
   * caller passes both.
   */
  newButtonLabel?: string
  onCreateNew?: () => void

  /** If true, the create button will be hidden on mobile. */
  hideNewOnMobile?: boolean
}

/**
 * The "Create X" action, normalised across both prop spellings.
 *
 * Returns `undefined` when either half of a pair is missing, which is what lets
 * a caller that only sometimes allows creating (e.g. `UserList`, which gates on
 * `isAdmin`) pass `undefined` and simply get no button.
 */
function createAction(
  props: ListPageControlsProps,
): { label: string; onClick: () => void } | undefined {
  const onClick = props.onCreateClick ?? props.onCreateNew
  if (!onClick) return undefined

  const label = props.createLabel ?? props.newButtonLabel
  return label ? { label, onClick } : undefined
}

/**
 * Controls for a paginated list page.
 *
 * Owns the search slot, the list card and the create action, so a list page is
 * just a query plus this component. The rows wrap rather than laying out on a
 * fixed grid, so a long search field or a long "Create X" label reflows at
 * 375px instead of overflowing.
 *
 * Pagination is cursor-based throughout: GraphQL connections only know whether
 * there is a next page, and `usePages` remembers the cursors already visited so
 * back works without a page count. Lists paginated up front are expected to use
 * `PageControls` (which shows "Page N of M") instead of going through here.
 *
 * `data-cy='paginated-list'` wraps `slots.list`, back/next are real
 * `<button>`s, and the create action is a button on desktop but a floating
 * action button on mobile.
 */
export default function ListPageControls(
  props: ListPageControlsProps,
): React.ReactNode {
  const create = createAction(props)

  const isMobile = useIsWidthDown('md')

  const [back, next, reset] = usePages(props.nextCursor)
  const urlKey = useURLKey()

  /*
   * Reset to the first page on navigation.
   *
   * Keyed on `urlKey` only: `reset` and `props.onCursorChange` change identity
   * on every render (the latter is usually a `setState` setter behind an inline
   * arrow), so adding them to the deps would re-run this on every render and
   * bounce the cursor back to the first page.
   */
  useEffect(() => {
    if (!props.onCursorChange) return
    props.onCursorChange(reset())
  }, [urlKey])

  /*
   * The back button is only meaningful when someone is listening for cursor
   * changes, so a caller that passes `nextCursor` without `onCursorChange` gets
   * no dead disabled button.
   */
  const showBack = !!props.onCursorChange
  const backDisabled = !back
  const nextDisabled = !next || !!props.loading

  function goBack(): void {
    if (backDisabled) return

    const cursor = back?.()
    if (cursor !== undefined) props.onCursorChange?.(cursor)

    window.scrollTo(0, 0)
  }

  function goNext(): void {
    if (nextDisabled) return

    const cursor = next?.()
    if (cursor !== undefined) props.onCursorChange?.(cursor)

    window.scrollTo(0, 0)
  }

  function handleCreateClick(): void {
    create?.onClick()
  }

  /** Desktop create action; the mobile path uses the floating button instead. */
  function CreateButton({
    label,
    onClick,
  }: {
    label: string
    onClick: () => void
  }): React.ReactElement {
    return (
      <button
        type='button'
        onClick={onClick}
        data-cy='create-button'
        className='ga-btn ga-btn-primary'
      >
        <Add />
        Create {label}
      </button>
    )
  }

  return (
    <div className={cx('flex w-full min-w-0 flex-col gap-2', props.className)}>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        {props.slots.search ? (
          <div className='min-w-0'>{props.slots.search}</div>
        ) : null}

        {create && !isMobile && (
          <CreateButton label={create.label} onClick={handleCreateClick} />
        )}
      </div>

      <Card data-cy='paginated-list'>{props.slots.list}</Card>

      <div className='flex flex-wrap items-center justify-end gap-1'>
        {showBack && (
          <IconButton
            title='back page'
            aria-label='Back page'
            data-cy='back-button'
            disabled={backDisabled}
            onClick={goBack}
          >
            <ChevronLeft />
          </IconButton>
        )}

        <IconButton
          title='next page'
          aria-label='Next page'
          data-cy='next-button'
          disabled={nextDisabled}
          onClick={goNext}
        >
          {props.loading ? <Spinner size={20} /> : <ChevronRight />}
        </IconButton>
      </div>

      {create && isMobile && !props.hideNewOnMobile && (
        <CreateFAB
          onClick={handleCreateClick}
          tooltip={`Create ${create.label}`}
        />
      )}
    </div>
  )
}
