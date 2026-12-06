import React, { useEffect, useRef } from 'react'
import { Divider, List, ListItem, ListItemText, Typography, cx } from '../../ui'
import { OpenInNew } from '../../icons'
import { DateTime } from 'luxon'
import AppLink from '../../util/AppLink'
import { DebugMessage } from '../../../schema'
import { MessageHistory } from '../../alerts/AlertDetailLogs'

interface Props {
  onClose: () => void
  log: DebugMessage | null
}

/** A label/value row whose value opens in a new tab. */
function LinkRow(props: {
  label: string
  value: React.ReactNode
  to: string
}): React.JSX.Element {
  return (
    <ListItem divider>
      <ListItemText
        primary={props.label}
        secondary={
          <AppLink
            className='inline-flex items-center gap-1'
            to={props.to}
            newTab
          >
            <span className='truncate'>{props.value}</span>
            <OpenInNew aria-hidden className='h-4 w-4 shrink-0' />
          </AppLink>
        }
        secondaryTypographyProps={{ component: 'div' }}
      />
    </ListItem>
  )
}

/**
 * The log-details panel.
 *
 * A fixed right-hand column from `md` up (replacing MUI's `Drawer`) and a full
 * width stack below it, so nothing overflows a 375px screen. Clicks outside it
 * close the panel, which is what MUI's `ClickAwayListener` used to do.
 */
export default function AdminMessageLogDrawer(props: Props): React.JSX.Element {
  const { onClose, log } = props
  const panelRef = useRef<HTMLDivElement>(null)

  const isOpen = Boolean(log)

  useEffect(() => {
    if (!isOpen) return

    // `mouseup` so the row click that opened the panel does not close it again.
    const onMouseUp = (event: MouseEvent): void => {
      const panel = panelRef.current
      if (
        panel &&
        event.target instanceof Node &&
        !panel.contains(event.target)
      )
        onClose()
    }
    document.addEventListener('mouseup', onMouseUp)
    return () => document.removeEventListener('mouseup', onMouseUp)
  }, [isOpen, onClose])

  const sentAtText = (): string => {
    return log?.sentAt
      ? DateTime.fromISO(log.sentAt).toFormat('fff')
      : 'Not Sent'
  }

  return (
    <div
      ref={panelRef}
      data-cy='debug-message-details'
      className={cx(
        'w-full min-w-0 overflow-y-auto border-b border-line bg-surface p-4',
        'md:fixed md:inset-y-0 md:right-0 md:w-[30vw] md:border-b-0 md:border-l',
      )}
    >
      <Typography variant='h6' className='mb-4'>
        Log Details
      </Typography>
      <Divider />
      <List>
        {!!log?.id && (
          <ListItem divider>
            <ListItemText primary='ID' secondary={log.id} />
          </ListItem>
        )}
        {!!log?.createdAt && (
          <ListItem divider>
            <ListItemText
              primary='Created At'
              secondary={DateTime.fromISO(log.createdAt).toFormat('fff')}
            />
          </ListItem>
        )}
        {!!log?.updatedAt && (
          <ListItem divider>
            <ListItemText
              primary='Updated At'
              secondary={DateTime.fromISO(log.updatedAt).toFormat('fff')}
            />
          </ListItem>
        )}
        <ListItem divider>
          <ListItemText primary='Sent At' secondary={sentAtText()} />
        </ListItem>
        {!!log?.retryCount && (
          <ListItem divider>
            <ListItemText primary='Retry Count' secondary={log.retryCount} />
          </ListItem>
        )}

        {!!log?.type && (
          <ListItem divider>
            <ListItemText primary='Notification Type' secondary={log.type} />
          </ListItem>
        )}
        {!!log?.status && (
          <ListItem divider>
            <ListItemText primary='Current Status' secondary={log.status} />
          </ListItem>
        )}

        {!!log?.userID && !!log?.userName && (
          <LinkRow
            label='User'
            value={log.userName}
            to={`/users/${log.userID}`}
          />
        )}
        {!!log?.serviceID && !!log?.serviceName && (
          <LinkRow
            label='Service'
            value={log.serviceName}
            to={`/services/${log.serviceID}`}
          />
        )}
        {!!log?.alertID && (
          <LinkRow
            label='Alert'
            value={log.alertID}
            to={`/alerts/${log.alertID}`}
          />
        )}

        {!!log?.source && (
          <ListItem divider>
            <ListItemText primary='Source' secondary={log.source} />
          </ListItem>
        )}
        {!!log?.destination && (
          <ListItem divider>
            <ListItemText primary='Destination' secondary={log.destination} />
          </ListItem>
        )}
        {!!log?.providerID && (
          <ListItem divider>
            <ListItemText primary='Provider ID' secondary={log.providerID} />
          </ListItem>
        )}
        {!!log?.id && (
          <ListItem divider>
            <ListItemText
              primary='Status History'
              secondary={<MessageHistory noIndent messageID={log.id} />}
            />
          </ListItem>
        )}
      </List>
    </div>
  )
}
