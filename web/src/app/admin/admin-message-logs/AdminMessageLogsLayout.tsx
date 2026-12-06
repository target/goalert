import React, { useState } from 'react'
import { Chip, Typography } from '../../ui'
import { DateTime } from 'luxon'
import { gql, useQuery } from 'urql'
import AdminMessageLogsControls from './AdminMessageLogsControls'
import AdminMessageLogDrawer from './AdminMessageLogDrawer'
import { DebugMessage, MessageLogConnection } from '../../../schema'
import AdminMessageLogsGraph from './AdminMessageLogsGraph'
import toTitleCase from '../../util/toTitleCase'
import { useMessageLogsParams } from './util'
import ListPageControls from '../../lists/ListPageControls'
import FlatList, { FlatListListItem } from '../../lists/FlatList'

const query = gql`
  query messageLogsQuery($input: MessageLogSearchOptions) {
    messageLogs(input: $input) {
      nodes {
        id
        createdAt
        updatedAt
        type
        status
        userID
        userName
        source
        destination
        serviceID
        serviceName
        alertID
        providerID
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`

const context = { suspense: false }

/** Chip colours per log status; the token pairs read the same in dark mode. */
const STATUS_CLASSES: Record<string, string> = {
  success: 'border-ok/40 bg-ok-soft text-ok',
  error: 'border-err/40 bg-err-soft text-err',
  warning: 'border-warn/40 bg-warn-soft text-warn',
  info: 'border-info/40 bg-info-soft text-info',
}

function statusClass(status: string): string {
  const s = status.toLowerCase()
  if (s.includes('deliver') || s.includes('sent') || s.includes('read'))
    return STATUS_CLASSES.success
  if (s.includes('fail')) return STATUS_CLASSES.error
  if (s.includes('temp')) return STATUS_CLASSES.warning
  if (s.includes('pend')) return STATUS_CLASSES.info
  return STATUS_CLASSES.info
}

export default function AdminMessageLogsLayout(): React.JSX.Element {
  const [selectedLog, setSelectedLog] = useState<DebugMessage | null>(null)

  const [{ search, start, end }] = useMessageLogsParams()
  const [cursor, setCursor] = useState('')

  const logsInput = {
    search,
    createdAfter: start,
    createdBefore: end,
    after: cursor,
  }

  const [q] = useQuery<{ messageLogs: MessageLogConnection }>({
    query,
    variables: { input: logsInput },
    context,
  })
  const nextCursor = q.data?.messageLogs.pageInfo.hasNextPage
    ? q.data?.messageLogs.pageInfo.endCursor
    : ''

  function mapLogToListItem(log: DebugMessage): FlatListListItem {
    const status = toTitleCase(log.status)

    return {
      onClick: () => setSelectedLog(log),
      selected: log.id === selectedLog?.id,
      title: `${log.type} Notification`,
      subText: (
        <div className='flex min-w-0 flex-col gap-1'>
          <span className='truncate'>Destination: {log.destination}</span>
          {log.serviceName && (
            <span className='truncate'>Service: {log.serviceName}</span>
          )}
          {log.userName && (
            <span className='truncate'>User: {log.userName}</span>
          )}
          <span>
            <Chip label={status} className={statusClass(status)} />
          </span>
        </div>
      ),
      secondaryAction: (
        <Typography variant='body2' component='div' color='textSecondary'>
          {DateTime.fromISO(log.createdAt).toFormat('fff')}
        </Typography>
      ),
    }
  }

  return (
    <React.Fragment>
      <AdminMessageLogDrawer
        onClose={() => setSelectedLog(null)}
        log={selectedLog}
      />
      <div className='flex w-full min-w-0 flex-col gap-2'>
        <div className='w-full min-w-0'>
          <AdminMessageLogsControls />
        </div>

        <AdminMessageLogsGraph />

        <div className='w-full min-w-0'>
          <ListPageControls
            nextCursor={nextCursor}
            onCursorChange={setCursor}
            loading={q.fetching}
            slots={{
              list: (
                <FlatList
                  emptyMessage='No results'
                  items={q.data?.messageLogs.nodes.map(mapLogToListItem) || []}
                />
              ),
            }}
          />
        </div>
      </div>
    </React.Fragment>
  )
}
