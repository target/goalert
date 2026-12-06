import React, { useState } from 'react'
import { useQuery, gql } from '@apollo/client'
import { useQuery as urqlUseQuery, gql as urqlGql } from 'urql'
import _ from 'lodash'
import { POLL_INTERVAL } from '../config'
import { Time } from '../util/Time'
import {
  AlertLogEntry,
  MessageStatusHistory,
  NotificationStatus,
} from '../../schema'
import { Button, List, ListItem, ListItemIcon, ListItemText } from '../ui'
import { ChevronDown, ChevronRight } from '../icons'
import { DateTime, Duration } from 'luxon'

const FETCH_LIMIT = 149
const QUERY_LIMIT = 35

const query = gql`
  query getAlert($id: Int!, $input: AlertRecentEventsOptions) {
    alert(id: $id) {
      id
      recentEvents(input: $input) {
        nodes {
          id
          timestamp
          message
          state {
            details
            status
          }
          messageID
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`

const assertNever = (s: never): never => {
  throw new Error('Unknown notification status: ' + s)
}

/** Status -> Tailwind text-color class; `''` when the status is unknown. */
const getLogStatusClass = (status: NotificationStatus): string => {
  switch (status) {
    case 'OK':
      return 'text-ok'
    case 'WARN':
      return 'text-warn'
    case 'ERROR':
      return 'text-err'
    default:
      assertNever(status)
      return ''
  }
}

const histQuery = urqlGql`
  query getMessageHistory($id: ID!) {
    messageStatusHistory(id: $id) {
      timestamp
      status
      details
    }
  }
`

function getDur(a: string, b: string): Duration {
  if (a === b) {
    return Duration.fromMillis(1)
  }
  const thisEvent = DateTime.fromISO(a)
  const prevEvent = DateTime.fromISO(b)
  const dur = thisEvent.diff(prevEvent, 'milliseconds')

  return dur
}

export interface MessageHistoryProps {
  messageID: string
  noIndent?: boolean
}
const noSuspense = {
  suspense: false,
}
export function MessageHistory(props: MessageHistoryProps): React.ReactNode {
  const [hist] = urqlUseQuery({
    query: histQuery,
    variables: { id: props.messageID },
    context: noSuspense,
  })

  const data: MessageStatusHistory[] = hist.data?.messageStatusHistory || []

  return (
    <List>
      {hist.fetching && <ListItem>Loading...</ListItem>}
      {hist.error && <ListItem>Error: {hist.error.message}</ListItem>}
      {data && data.length === 0 && <ListItem>No history found</ListItem>}
      {data &&
        data.map((entry, idx) => (
          <ListItem key={idx} className='pr-0'>
            {/* for spacing */}
            {!props.noIndent && <ListItemIcon />}
            <ListItemText
              primary={
                idx === 0 ? (
                  `Status: ${entry.status} (current)`
                ) : (
                  <Time
                    prefix={'Status: ' + entry.status + ' ('}
                    suffix=')'
                    units={['hours', 'minutes', 'seconds', 'milliseconds']}
                    duration={getDur(entry.timestamp, data[idx - 1].timestamp)}
                  />
                )
              }
              secondary={entry.details}
            />
          </ListItem>
        ))}
    </List>
  )
}

interface LogEventProps {
  event: AlertLogEntry
  showExactTimes?: boolean
}

function LogEventHeader(props: LogEventProps): React.ReactNode {
  const details = _.upperFirst(props.event?.state?.details ?? '')
  const status = (props.event?.state?.status ?? '') as NotificationStatus

  return (
    <React.Fragment>
      <ListItemText
        primary={props.event.message}
        secondary={
          details && status ? (
            <span className={getLogStatusClass(status)}>{details}</span>
          ) : (
            details
          )
        }
      />
      <div className='w-max shrink-0'>
        <ListItemText
          secondary={
            <Time
              time={props.event.timestamp}
              format={props.showExactTimes ? 'default' : 'relative'}
            />
          }
        />
      </div>
    </React.Fragment>
  )
}

/**
 * One log row, expanding to its message-status history.
 *
 * MUI's `Accordion` (which owned a portal-free disclosure of its own) becomes a
 * `button`-driven row plus `ui/Collapse`-style conditional render, so the
 * history is still only mounted while expanded.
 */
function LogEvent(props: LogEventProps): React.ReactNode {
  const [expanded, setExpanded] = useState(false)

  if (!props.event.messageID)
    return (
      <ListItem divider>
        <LogEventHeader
          event={props.event}
          showExactTimes={props.showExactTimes}
        />
      </ListItem>
    )

  return (
    <ListItem divider className='block'>
      <button
        type='button'
        aria-expanded={expanded}
        aria-controls='panel1d-content'
        id='panel1d-header'
        onClick={(): void => setExpanded(!expanded)}
        className='flex w-full cursor-pointer items-center gap-3 py-1 text-left'
      >
        <span className='flex shrink-0 items-center justify-center text-ink-soft'>
          {expanded ? <ChevronDown /> : <ChevronRight />}
        </span>
        <LogEventHeader
          event={props.event}
          showExactTimes={props.showExactTimes}
        />
      </button>
      {expanded && (
        <div id='panel1d-content' className='pr-0 pl-8'>
          <MessageHistory messageID={props.event.messageID} />
        </div>
      )}
    </ListItem>
  )
}

interface AlertDetailLogsProps {
  alertID: number
  showExactTimes?: boolean
}

export default function AlertDetailLogs(
  props: AlertDetailLogsProps,
): React.JSX.Element {
  const [poll, setPoll] = useState(POLL_INTERVAL)
  const { data, error, loading, fetchMore } = useQuery(query, {
    pollInterval: poll,
    variables: { id: props.alertID, input: { limit: QUERY_LIMIT } },
  })

  const events = _.orderBy(
    data?.alert?.recentEvents?.nodes ?? [],
    ['timestamp'],
    ['desc'],
  )
  const pageInfo = _.get(data, 'alert.recentEvents.pageInfo', {})

  const doFetchMore = (): void => {
    setPoll(0)
    fetchMore({
      variables: {
        id: props.alertID,
        input: {
          after: pageInfo.endCursor,
          limit: FETCH_LIMIT,
        },
      },
      updateQuery: (prev, { fetchMoreResult }) => {
        if (!fetchMoreResult) return prev
        return {
          alert: {
            ...fetchMoreResult.alert,
            recentEvents: {
              ...fetchMoreResult.alert.recentEvents,
              nodes: prev.alert.recentEvents.nodes.concat(
                fetchMoreResult.alert.recentEvents.nodes,
              ),
            },
          },
        }
      },
    })
  }

  const renderList = (
    items: React.JSX.Element | JSX.Element[],
    loadMore?: boolean,
  ): React.JSX.Element => {
    return (
      <List data-cy='alert-logs'>
        {items}
        {loadMore && (
          <li className='px-1 py-1'>
            <Button
              fullWidth
              onClick={doFetchMore}
              variant='outlined'
              data-cy='load-more-logs'
            >
              Load More
            </Button>
          </li>
        )}
      </List>
    )
  }

  if (events.length === 0) {
    return renderList(
      <ListItem>
        <ListItemText primary='No events.' />
      </ListItem>,
    )
  }

  if (error) {
    return renderList(
      <ListItem>
        <ListItemText primary={error.message} />
      </ListItem>,
    )
  }

  if (loading && !data) {
    return renderList(
      <ListItem>
        <ListItemText primary='Loading...' />
      </ListItem>,
    )
  }

  return renderList(
    events.map((event, idx) => (
      <LogEvent key={idx} showExactTimes={props.showExactTimes} event={event} />
    )),
    pageInfo.hasNextPage,
  )
}
