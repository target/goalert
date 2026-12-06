import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  Divider,
  List,
  ListItem,
  ListItemText,
  Typography,
  cx,
} from '../../ui'
import { GQLAPIKey } from '../../../schema'
import AdminAPIKeyDeleteDialog from './AdminAPIKeyDeleteDialog'
import AdminAPIKeyEditDialog from './AdminAPIKeyEditDialog'
import { Time } from '../../util/Time'
import { gql, useQuery } from 'urql'
import Spinner from '../../loading/components/Spinner'
import { GenericError } from '../../error-pages'
import AdminAPIKeyShowQueryDialog from './AdminAPIKeyShowQueryDialog'

// query for getting existing API Keys
const query = gql`
  query gqlAPIKeysQuery {
    gqlAPIKeys {
      id
      name
      description
      createdAt
      createdBy {
        id
        name
      }
      updatedAt
      updatedBy {
        id
        name
      }
      lastUsed {
        time
        ua
        ip
      }
      expiresAt
      query
      role
    }
  }
`

// property for this object
interface Props {
  onClose: () => void
  apiKeyID?: string
  onDuplicateClick: () => void
}

function ActionBy(props: {
  label: string
  time?: string
  name?: string
}): React.ReactNode {
  let record: React.ReactNode = 'Never'
  if (props.time && props.name) {
    record = (
      <React.Fragment>
        <Time format='relative' time={props.time} /> by {props.name}
      </React.Fragment>
    )
  } else if (props.time) {
    record = <Time format='relative' time={props.time} />
  }

  return (
    <ListItem divider>
      <ListItemText primary={props.label} secondary={record} />
    </ListItem>
  )
}

/**
 * The details panel.
 *
 * A fixed right-hand column from `md` up (replacing MUI's `Drawer`) and a full
 * width stack below it, so nothing overflows a 375px screen. Clicks outside it
 * close the panel, which is what MUI's `ClickAwayListener` used to do.
 */
export default function AdminAPIKeyDrawer(props: Props): React.JSX.Element {
  const { onClose, apiKeyID } = props
  const isOpen = Boolean(apiKeyID)
  const [deleteDialog, setDialogDialog] = useState(false)
  const [editDialog, setEditDialog] = useState(false)
  const [showQuery, setShowQuery] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  // Get API Key triggers/actions
  const context = useMemo(() => ({ additionalTypenames: ['GQLAPIKey'] }), [])
  const [{ data, error }] = useQuery({ query, context })
  const apiKey: GQLAPIKey =
    data?.gqlAPIKeys?.find((d: GQLAPIKey) => {
      return d.id === apiKeyID
    }) || ({} as GQLAPIKey)

  useEffect(() => {
    if (!isOpen) return
    if (!data || apiKey.id) return

    // If the API Key is not found, close the drawer.
    onClose()
  }, [isOpen, data, apiKey.id])

  useEffect(() => {
    if (!isOpen) return

    // `mouseup` so the drag that opened the panel does not close it again.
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

  const lastUsed = apiKey?.lastUsed || null

  if (error) {
    return <GenericError error={error.message} />
  }

  if (isOpen && !apiKey.id) {
    return <Spinner />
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
      <Suspense>
        {showQuery && (
          <AdminAPIKeyShowQueryDialog
            apiKeyID={apiKey.id}
            onClose={() => setShowQuery(false)}
          />
        )}
        {deleteDialog ? (
          <AdminAPIKeyDeleteDialog
            onClose={(yes: boolean): void => {
              setDialogDialog(false)

              if (yes) {
                onClose()
              }
            }}
            apiKeyID={apiKey.id}
          />
        ) : null}
        {editDialog ? (
          <AdminAPIKeyEditDialog
            onClose={() => setEditDialog(false)}
            apiKeyID={apiKey.id}
          />
        ) : null}
      </Suspense>

      <Typography variant='h6' className='mb-4'>
        API Key Details
      </Typography>
      <Divider />
      <List>
        <ListItem divider>
          <ListItemText primary='Name' secondary={apiKey.name} />
        </ListItem>
        <ListItem divider>
          <ListItemText primary='Description' secondary={apiKey.description} />
        </ListItem>
        <ListItem divider>
          <ListItemText primary='Role' secondary={apiKey.role} />
        </ListItem>
        <ListItem divider>
          <ListItemText
            primary='Query'
            secondary={
              <Button
                variant='outlined'
                size='small'
                className='mt-2'
                onClick={() => setShowQuery(true)}
              >
                Show Query
              </Button>
            }
          />
        </ListItem>
        <ActionBy
          label='Created'
          time={apiKey.createdAt}
          name={apiKey.createdBy?.name}
        />
        <ActionBy
          label='Updated'
          time={apiKey.updatedAt}
          name={apiKey.updatedBy?.name}
        />
        <ActionBy label='Expires' time={apiKey.expiresAt} />

        <ActionBy
          label='Last Used'
          time={lastUsed?.time}
          name={lastUsed ? lastUsed.ua + ' from ' + lastUsed.ip : ''}
        />
      </List>
      <div className='flex flex-wrap justify-end gap-2 p-4'>
        <Button onClick={(): void => setDialogDialog(true)}>Delete</Button>
        <Button onClick={(): void => setEditDialog(true)}>Edit</Button>
        <Button
          onClick={() => props.onDuplicateClick()}
          title='Create a new API Key with the same settings as this one.'
        >
          Duplicate
        </Button>
      </div>
    </div>
  )
}
