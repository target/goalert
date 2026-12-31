import React, { useMemo, useState, useEffect, useRef } from 'react'
import { useQuery, AnyVariables, DocumentInput } from 'urql'
import { Card, Grid } from '@mui/material'
import { useURLKey, useURLParam } from '../actions/hooks'
import { PaginatedList, PaginatedListItemProps } from './PaginatedList'
import { ITEMS_PER_PAGE } from '../config'
import { fieldAlias } from '../util/graphql'
import { DocumentNode } from 'graphql'
import ControlledPaginatedList, {
  ControlledPaginatedListProps,
} from './ControlledPaginatedList'
import { PageControls } from './PageControls'
import { ListHeader } from './ListHeader'
import CreateFAB from './CreateFAB'
import { useIsWidthDown } from '../util/useWidth'

// any && object type map
// used for objects with unknown key/values from parent
interface ObjectMap {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}

// the largest `first` value accepted by the API
const MAX_ITEMS = 1000

export interface _QueryListProps extends ControlledPaginatedListProps {
  /*
   * query must provide a single field that returns nodes
   *
   * For example:
   *   ```graphql
   *   query Services {
   *     services {
   *       nodes {
   *         id
   *         name
   *         description
   *       }
   *     }
   *   }
   *  ```
   */

  query: DocumentInput

  // mapDataNode should map the struct from each node in `nodes` to the struct required by a PaginatedList item
  mapDataNode?: (n: ObjectMap) => PaginatedListItemProps

  // variables will be added to the initial query. Useful for things like `favoritesFirst` or alert filters
  // note: The `input.search` and `input.first` parameters are included by default, but can be overridden
  variables?: ObjectMap

  // mapVariables transforms query variables just before submission
  mapVariables?: (vars: ObjectMap) => AnyVariables

  renderCreateDialog?: (onClose: () => void) => JSX.Element | undefined

  createLabel?: string
  hideCreate?: boolean
  pause?: boolean
}

export type QueryListProps = Omit<_QueryListProps, 'items'>

export default function QueryList(props: QueryListProps): React.JSX.Element {
  const {
    mapDataNode = (n: ObjectMap) => ({
      id: n.id,
      title: n.name,
      url: n.id,
      subText: n.description,
    }),
    query,
    variables = {},
    noSearch,
    mapVariables = (v) => v,
    renderCreateDialog,
    createLabel,
    hideCreate,
    ...listProps
  } = props
  const { input, ...vars } = variables
  const [page, setPage] = useState(0)
  const [showCreate, setShowCreate] = useState(false)
  const isMobile = useIsWidthDown('md')

  const [searchParam] = useURLParam('search', '')
  const urlKey = useURLKey()
  const aliasedQuery = useMemo(
    () => fieldAlias(query as DocumentNode, 'data'),
    [query],
  )

  const queryVariables = {
    ...vars,
    input: {
      first: ITEMS_PER_PAGE,
      ...input,
    },
  }

  if (searchParam) {
    queryVariables.input.search = searchParam
  }

  const itemsPerPage: number = queryVariables.input.first
  const listKey = JSON.stringify(queryVariables)

  // Loading more grows `first`, it only applies to the list it was requested for.
  const [more, setMore] = useState({ listKey, first: itemsPerPage })
  const first = more.listKey === listKey ? more.first : itemsPerPage

  // reset pageNumber on page reload
  useEffect(() => {
    setPage(0)
  }, [urlKey])

  // forget loaded items, so returning to a previous list starts over
  useEffect(() => {
    setMore({ listKey: '', first: itemsPerPage })
  }, [listKey])

  // `cache-first` stops the periodic refetch once additional items are loaded,
  // mutations will still invalidate the results.
  const context = useMemo(
    () => ({
      suspense: false,
      requestPolicy:
        first > itemsPerPage
          ? ('cache-first' as const)
          : ('cache-and-network' as const),
    }),
    [first > itemsPerPage],
  )

  const [{ data, error, fetching, operation }] = useQuery({
    query: aliasedQuery,
    variables: mapVariables({
      ...queryVariables,
      input: { ...queryVariables.input, first },
    }),
    context,
    pause: !!props.pause,
  })

  // urql retains the previous result while fetching, discard it if it belongs
  // to a different list (e.g. the filter or search changed)
  const resultInput = (operation?.variables as ObjectMap | undefined)?.input
  const isOtherList =
    JSON.stringify({ ...resultInput, first: 0 }) !==
    JSON.stringify({
      ...(mapVariables(queryVariables) as ObjectMap).input,
      first: 0,
    })
  const isStale = fetching && isOtherList

  // urql clears data when a request fails, keep showing the last good result
  const lastGood = useRef<{ listKey: string; data: ObjectMap }>()
  if (data && !isOtherList) lastGood.current = { listKey, data }
  const result =
    data ??
    (lastGood.current?.listKey === listKey ? lastGood.current.data : undefined)

  const nodes = (!isStale && result?.data?.nodes) || []
  const items = nodes.map(mapDataNode)
  const itemCount = items.length
  let loadMore: ((numberToLoad?: number) => void) | undefined

  // isLoading returns true if the parent says we are, or
  // we are currently on an incomplete page and `loadMore` is available.
  const isLoading = (() => {
    if (props.pause) return true

    if ((!result || isStale) && fetching) return true

    // We are on a future/incomplete page and loadMore is true
    if ((page + 1) * ITEMS_PER_PAGE > itemCount && loadMore) return true

    return false
  })()

  const pageCount = Math.ceil(items.length / ITEMS_PER_PAGE)

  if (itemCount < ITEMS_PER_PAGE && page > 0) setPage(0)

  if (!isStale && result?.data?.pageInfo?.hasNextPage && first < MAX_ITEMS) {
    loadMore = (numberToLoad?: number) =>
      setMore({
        listKey,
        first: Math.min(itemCount + (numberToLoad || itemsPerPage), MAX_ITEMS),
      })
  }

  // a failed request must not look like an empty list
  const emptyMessage = error && !result ? error.message : listProps.emptyMessage

  function renderList(): React.JSX.Element {
    if (
      props.checkboxActions?.length ||
      props.secondaryActions ||
      !props.noSearch
    ) {
      return (
        <ControlledPaginatedList
          {...listProps}
          emptyMessage={emptyMessage}
          listHeader={
            <ListHeader
              cardHeader={props.cardHeader}
              headerNote={props.headerNote}
              headerAction={props.headerAction}
            />
          }
          items={items}
          itemsPerPage={itemsPerPage}
          page={page}
          isLoading={isLoading}
          loadMore={loadMore}
          noSearch={noSearch}
          renderCreateDialog={renderCreateDialog}
          createLabel={createLabel}
          hideCreate={hideCreate}
        />
      )
    }

    return (
      <Grid item xs={12}>
        <Card>
          <ListHeader
            cardHeader={props.cardHeader}
            headerNote={props.headerNote}
            headerAction={props.headerAction}
          />
          <PaginatedList
            {...listProps}
            emptyMessage={emptyMessage}
            key={urlKey}
            items={items}
            page={page}
            isLoading={isLoading}
            itemsPerPage={itemsPerPage}
            loadMore={loadMore}
          />
        </Card>
      </Grid>
    )
  }

  return (
    <Grid container spacing={2} data-ql='true' data-ql-ready={!isLoading}>
      {renderList()}
      {!props.infiniteScroll && (
        <PageControls
          pageCount={pageCount}
          loadMore={loadMore}
          page={page}
          setPage={setPage}
          isLoading={isLoading}
        />
      )}
      {!hideCreate && isMobile && renderCreateDialog && createLabel && (
        <React.Fragment>
          <CreateFAB
            onClick={() => setShowCreate(true)}
            title={`Create ${createLabel}`}
          />
          {showCreate && renderCreateDialog(() => setShowCreate(false))}
        </React.Fragment>
      )}
    </Grid>
  )
}
