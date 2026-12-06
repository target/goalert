import React, { ReactNode, ReactElement } from 'react'
import {
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemSecondaryAction,
  ListItemText,
  Skeleton,
  Typography,
} from '../ui'
import InfiniteScroll from 'react-infinite-scroll-component'
import { useIsWidthDown } from '../util/useWidth'
import { FavoriteIcon } from '../util/SetFavoriteButton'
import { ITEMS_PER_PAGE } from '../config'
import Spinner from '../loading/components/Spinner'
import { CheckboxItemsProps } from './ControlledPaginatedList'
import { AppLinkListItem } from '../util/AppLink'
import { debug } from '../util/debug'
import { statusBorder } from '../theme/useStatusColors'

function LoadingItem(props: { dense?: boolean }): React.JSX.Element {
  return (
    <ListItem dense={props.dense}>
      <Skeleton variant='rectangular' className='w-full'>
        <ListItemText primary='.' secondary='.' />
      </Skeleton>
    </ListItem>
  )
}

export interface PaginatedListProps {
  items: PaginatedListItemProps[] | CheckboxItemsProps[]
  itemsPerPage?: number

  page?: number

  isLoading?: boolean
  loadMore?: (numberToLoad?: number) => void

  // disables the placeholder display during loading
  noPlaceholder?: boolean

  // provide a custom message to display if there are no results
  emptyMessage?: string

  // if set, loadMore will be called when the user
  // scrolls to the bottom of the list. appends list
  // items to the list rather than rendering a new page
  infiniteScroll?: boolean
}

export interface PaginatedListItemProps {
  url?: string
  title: string
  subText?: ReactNode
  isFavorite?: boolean
  icon?: ReactElement // renders a list item icon (or avatar)
  action?: ReactNode
  status?: 'ok' | 'warn' | 'err'
  onClick?: () => void
  selected?: boolean
}

export function PaginatedList(props: PaginatedListProps): React.JSX.Element {
  const {
    items = [],
    itemsPerPage = ITEMS_PER_PAGE,
    page,
    infiniteScroll,
    isLoading,
    loadMore,
    emptyMessage = 'No results',
    noPlaceholder,
  } = props

  const fullScreen = useIsWidthDown('md')

  function renderNoResults(): ReactElement {
    return (
      <ListItem>
        <ListItemText
          disableTypography
          secondary={
            <Typography
              variant='caption'
              data-cy='paginated-list-empty-message'
            >
              {emptyMessage}
            </Typography>
          }
        />
      </ListItem>
    )
  }

  function renderItem(item: PaginatedListItemProps, idx: number): ReactElement {
    // `statusBorder` draws a coloured left edge; the row's own padding is
    // preserved by offsetting it with an equal-width transparent border.
    const borderStyle = {
      borderLeft: statusBorder(item.status),
      borderTop: '3px solid transparent',
      borderBottom: '3px solid transparent',
    }

    // must be explicitly set when using, in accordance with TS definitions
    const urlProps = item.url
      ? {
          component: AppLinkListItem,
          to: item.url,
        }
      : {}
    const onClickProps = item.onClick ? { onClick: item.onClick } : {}

    const isInteractive = !!(item.url || item.onClick)

    const content = (
      <React.Fragment>
        {item.icon && <ListItemAvatar>{item.icon}</ListItemAvatar>}
        <ListItemText
          primary={item.title}
          secondary={item.subText}
          secondaryTypographyProps={
            {
              component: typeof item.subText !== 'string' ? 'div' : 'p',
              className: 'whitespace-normal',
            } as Record<string, unknown>
          }
          className='min-w-0 flex-1 break-words'
        />
      </React.Fragment>
    )

    const trailing = (
      <React.Fragment>
        {item.isFavorite && (
          <Avatar size={24} className='bg-transparent text-brand'>
            <FavoriteIcon />
          </Avatar>
        )}
        {item.action}
      </React.Fragment>
    )

    const hasTrailing = item.isFavorite || item.action

    if (isInteractive) {
      return (
        <ListItemButton
          style={borderStyle}
          dense={!fullScreen}
          key={'list_' + idx}
          selected={item.selected}
          {...urlProps}
          {...onClickProps}
        >
          {content}
          {hasTrailing && (
            <ListItemSecondaryAction
              // `pl-3` keeps the trailing controls off the text without the
              // old absolute-positioning overlap.
              className='relative right-auto top-auto translate-y-0 gap-2 pl-3'
            >
              {trailing}
            </ListItemSecondaryAction>
          )}
        </ListItemButton>
      )
    }

    return (
      <ListItem dense={!fullScreen} style={borderStyle} key={'list_' + idx}>
        {content}
        {hasTrailing && (
          <ListItemSecondaryAction className='relative right-auto top-auto translate-y-0 gap-2 pl-3'>
            {trailing}
          </ListItemSecondaryAction>
        )}
      </ListItem>
    )
  }

  function renderListItems(): ReactElement | ReactElement[] {
    if (items.length === 0 && !isLoading) return renderNoResults()

    let newItems: Array<PaginatedListItemProps> = items.slice()
    if (!infiniteScroll && page !== undefined) {
      newItems = items.slice(page * itemsPerPage, (page + 1) * itemsPerPage)
    }
    const renderedItems: ReactElement[] = newItems.map(renderItem)

    // Display full list when loading
    if (!noPlaceholder && isLoading) {
      while (renderedItems.length < itemsPerPage) {
        renderedItems.push(
          <LoadingItem
            dense={!fullScreen}
            key={'list_' + renderedItems.length}
          />,
        )
      }
    }

    return renderedItems
  }

  function renderList(): ReactElement {
    const dataCy = isLoading ? 'paginated-list-loading' : 'paginated-list'
    return <List data-cy={dataCy}>{renderListItems()}</List>
  }

  function renderAsInfiniteScroll(): ReactElement {
    const len = items.length

    return (
      <InfiniteScroll
        hasMore={Boolean(loadMore)}
        next={
          loadMore ||
          (() => {
            debug('next callback missing from InfiniteScroll')
          })
        }
        scrollableTarget='content'
        endMessage={
          len === 0 ? null : (
            <Typography
              className='flex justify-center py-1'
              color='textSecondary'
              variant='body2'
            >
              Displaying all results.
            </Typography>
          )
        }
        loader={
          <div className='flex justify-center py-1'>
            <Spinner text='Loading...' />
          </div>
        }
        dataLength={len}
      >
        {renderList()}
      </InfiniteScroll>
    )
  }

  return (
    <React.Fragment>
      {infiniteScroll ? renderAsInfiniteScroll() : renderList()}
    </React.Fragment>
  )
}
