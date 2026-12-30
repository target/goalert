import React, { useState } from 'react'
import { useClient, useQuery, gql } from 'urql'
import Button from '@mui/material/Button'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import makeStyles from '@mui/styles/makeStyles'
import _ from 'lodash'
import { Time } from '../util/Time'
import {
  AlertLogEntry,
  MessageStatusHistory,
  NotificationStatus,
  PageInfo,
} from '../../schema'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  AlertColor,
  ListItemIcon,
} from '@mui/material'
import { ChevronDown, ChevronRight } from 'mdi-material-ui'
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

const useStyles = makeStyles({
  logTimeContainer: {
    width: 'max-content',
  },
  sentAccordian: {},
})

const assertNever = (s: never): never => {
  throw new Error('Unknown notification status: ' + s)
}

const getLogStatusClass = (
  status: NotificationStatus,
): AlertColor | undefined => {
  switch (status) {
    case 'OK':
      return 'success'
    case 'WARN':
      return 'warning'
    case 'ERROR':
      return 'error'
    default:
      assertNever(status)
  }
}

const histQuery = gql`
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
  const [hist] = useQuery({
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
          <ListItem key={idx} sx={{ paddingRight: 0 }}>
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
  const classes = useStyles()
  const details = _.upperFirst(props.event?.state?.details ?? '')
  const status = (props.event?.state?.status ?? '') as NotificationStatus
  return (
    <React.Fragment>
      <ListItemText
        primary={props.event.message}
        secondary={details}
        secondaryTypographyProps={{
          color: status && getLogStatusClass(status),
        }}
      />
      <div>
        <ListItemText
          className={classes.logTimeContainer}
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
    <ListItem divider>
      <Accordion
        disableGutters
        elevation={1}
        sx={{ boxShadow: 'none', width: '100%' }}
        expanded={expanded}
        onChange={(_, expanded) => setExpanded(expanded)}
      >
        <AccordionSummary
          aria-controls='panel1d-content'
          id='panel1d-header'
          sx={{ padding: 0 }}
        >
          <ListItemIcon sx={{ display: 'flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown /> : <ChevronRight />}
          </ListItemIcon>
          <LogEventHeader
            event={props.event}
            showExactTimes={props.showExactTimes}
          />
        </AccordionSummary>
        <AccordionDetails sx={{ paddingRight: 0 }}>
          {expanded && <MessageHistory messageID={props.event.messageID} />}
        </AccordionDetails>
      </Accordion>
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
  const client = useClient()
  const [{ data, error, fetching }] = useQuery({
    query,
    variables: { id: props.alertID, input: { limit: QUERY_LIMIT } },
    context: noSuspense,
  })

  // entries (and position) retained after "Load More" is used
  const [older, setOlder] = useState<{
    alertID: number
    nodes: AlertLogEntry[]
    pageInfo: PageInfo
  }>()
  const loaded = older?.alertID === props.alertID ? older : undefined

  // the first page keeps refreshing, so entries it pushes out are kept in `loaded`
  const recent: AlertLogEntry[] = data?.alert?.recentEvents?.nodes ?? []
  const events = _.orderBy(
    _.uniqBy([...recent, ...(loaded?.nodes ?? [])], 'id'),
    ['timestamp'],
    ['desc'],
  )
  const pageInfo: Partial<PageInfo> =
    loaded?.pageInfo ?? data?.alert?.recentEvents?.pageInfo ?? {}

  const doFetchMore = async (): Promise<void> => {
    const res = await client
      .query(query, {
        id: props.alertID,
        input: { after: pageInfo.endCursor, limit: FETCH_LIMIT },
      })
      .toPromise()
    const next = res.data?.alert?.recentEvents
    if (!next) return

    setOlder({
      alertID: props.alertID,
      nodes: [...events, ...next.nodes],
      pageInfo: next.pageInfo,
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
          <Button
            style={{ width: '100%' }}
            onClick={doFetchMore}
            variant='outlined'
            data-cy='load-more-logs'
          >
            Load More
          </Button>
        )}
      </List>
    )
  }

  if (error) {
    return renderList(
      <ListItem>
        <ListItemText primary={error.message} />
      </ListItem>,
    )
  }

  if (fetching && !data) {
    return renderList(
      <ListItem>
        <ListItemText primary='Loading...' />
      </ListItem>,
    )
  }

  if (events.length === 0) {
    return renderList(
      <ListItem>
        <ListItemText primary='No events.' />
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
