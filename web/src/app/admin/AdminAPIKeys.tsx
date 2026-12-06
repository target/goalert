import React, { Suspense, useMemo, useState } from 'react'
import { Button, Card, Typography } from '../ui'
import { Add, Warning } from '../icons'
import { gql, useQuery } from 'urql'
import { DateTime } from 'luxon'
import AdminAPIKeysDrawer from './admin-api-keys/AdminAPIKeyDrawer'
import { GQLAPIKey, Query } from '../../schema'
import { Time } from '../util/Time'
import FlatList, { FlatListListItem } from '../lists/FlatList'
import Spinner from '../loading/components/Spinner'
import { GenericError } from '../error-pages'
import AdminAPIKeyCreateDialog from './admin-api-keys/AdminAPIKeyCreateDialog'
import AdminAPIKeyDeleteDialog from './admin-api-keys/AdminAPIKeyDeleteDialog'
import AdminAPIKeyEditDialog from './admin-api-keys/AdminAPIKeyEditDialog'
import OtherActions from '../util/OtherActions'

const query = gql`
  query gqlAPIKeysQuery {
    gqlAPIKeys {
      id
      name
      lastUsed {
        time
        ua
        ip
      }
      expiresAt
      query
    }
  }
`

export default function AdminAPIKeys(): React.JSX.Element {
  const [selectedAPIKey, setSelectedAPIKey] = useState<GQLAPIKey | null>(null)
  const [createDialog, setCreateDialog] = useState<boolean>(false)
  const [createFromID, setCreateFromID] = useState('')
  const [editDialog, setEditDialog] = useState<string | undefined>()
  const [deleteDialog, setDeleteDialog] = useState<string | undefined>()

  // Get API Key triggers/actions
  const context = useMemo(() => ({ additionalTypenames: ['GQLAPIKey'] }), [])
  const [{ data, error }] = useQuery<Pick<Query, 'gqlAPIKeys'>>({
    query,
    context,
  })

  if (error) {
    return <GenericError error={error.message} />
  }

  if (!data) {
    return <Spinner />
  }

  const sortedByName = data.gqlAPIKeys.sort((a: GQLAPIKey, b: GQLAPIKey) => {
    // We want to sort by name, but handle numbers in the name, in addition to text, so we'll break them out
    // into words and sort by each "word".

    // Split the name into words
    const aWords = a.name.split(' ')
    const bWords = b.name.split(' ')

    // Loop through each word
    for (let i = 0; i < aWords.length; i++) {
      // If the word doesn't exist in the other name, it should be sorted first
      if (!bWords[i]) {
        return 1
      }

      // If the word is a number, convert it to a number
      const aWord = isNaN(Number(aWords[i])) ? aWords[i] : Number(aWords[i])
      const bWord = isNaN(Number(bWords[i])) ? bWords[i] : Number(bWords[i])

      // If the words are not equal, return the comparison
      if (aWord !== bWord) {
        return aWord > bWord ? 1 : -1
      }
    }

    // If we've made it this far, the words are equal, so return 0
    return 0
  })

  const items = sortedByName.map((key: GQLAPIKey): FlatListListItem => {
    const hasExpired = DateTime.now() > DateTime.fromISO(key.expiresAt)

    return {
      selected: (key as GQLAPIKey).id === selectedAPIKey?.id,
      highlight: (key as GQLAPIKey).id === selectedAPIKey?.id,
      primaryText: <Typography>{key.name}</Typography>,
      disableTypography: true,
      icon: hasExpired ? (
        <Warning
          message={
            'This key expired ' + DateTime.fromISO(key.expiresAt).toRelative()
          }
          placement='top'
        />
      ) : undefined,
      subText: (
        <React.Fragment>
          <Typography variant='subtitle2' component='div' color='textSecondary'>
            <Time
              prefix={hasExpired ? 'Expired ' : 'Expires '}
              time={key.expiresAt}
              format='relative'
            />
          </Typography>
          <Typography variant='subtitle2' component='div' color='textSecondary'>
            {key.query.includes('mutation') ? '' : '(read-only)'}
          </Typography>
        </React.Fragment>
      ),
      secondaryAction: (
        <div className='flex min-w-40 flex-col items-end gap-1'>
          <Typography variant='subtitle2' component='div' color='textSecondary'>
            Last Used:&nbsp;
            {key.lastUsed ? (
              <Time format='relative' time={key.lastUsed.time} />
            ) : (
              `Never`
            )}
          </Typography>
          <OtherActions
            actions={[
              {
                label: 'Edit',
                onClick: (): void => setEditDialog(key.id),
              },
              {
                label: 'Delete',
                onClick: (): void => setDeleteDialog(key.id),
              },
              {
                label: 'Duplicate',
                onClick: (): void => {
                  setCreateDialog(true)
                  setCreateFromID(key.id)
                },
              },
            ]}
          />
        </div>
      ),
      onClick: () => setSelectedAPIKey(key),
    }
  })

  return (
    <React.Fragment>
      <Suspense>
        <AdminAPIKeysDrawer
          onClose={() => {
            setSelectedAPIKey(null)
          }}
          apiKeyID={selectedAPIKey?.id}
          onDuplicateClick={() => {
            setCreateDialog(true)
            setCreateFromID(selectedAPIKey?.id || '')
          }}
        />
      </Suspense>

      <Suspense>
        {createDialog && (
          <AdminAPIKeyCreateDialog
            fromID={createFromID}
            onClose={() => {
              setCreateDialog(false)
              setCreateFromID('')
            }}
          />
        )}
        {deleteDialog && (
          <AdminAPIKeyDeleteDialog
            onClose={(): void => {
              setDeleteDialog('')
            }}
            apiKeyID={deleteDialog}
          />
        )}
        {editDialog && (
          <AdminAPIKeyEditDialog
            onClose={() => setEditDialog('')}
            apiKeyID={editDialog}
          />
        )}
      </Suspense>
      <div className='w-full min-w-0 md:max-w-full'>
        <div className='flex justify-end pb-4'>
          <Button
            data-cy='new'
            onClick={() => setCreateDialog(true)}
            startIcon={<Add />}
          >
            Create API Key
          </Button>
        </div>
        <Card className='w-full p-0'>
          <FlatList emptyMessage='No Results' items={items} />
        </Card>
      </div>
    </React.Fragment>
  )
}
