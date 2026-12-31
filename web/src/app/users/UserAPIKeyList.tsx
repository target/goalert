import React, { useState } from 'react'
import { gql, useQuery } from 'urql'
import { Button, Card, Grid, Typography } from '@mui/material'
import { DateTime } from 'luxon'
import { GQLAPIKey } from '../../schema'
import CompList from '../lists/CompList'
import { CompListItemText } from '../lists/CompListItems'
import { Time } from '../util/Time'
import { Warning } from '../icons'
import { GenericError } from '../error-pages'
import Spinner from '../loading/components/Spinner'
import AdminAPIKeyShowQueryDialog from '../admin/admin-api-keys/AdminAPIKeyShowQueryDialog'

const query = gql`
  query userAPIKeys($userID: ID!) {
    user(id: $userID) {
      id
      gqlAPIKeys {
        id
        name
        description
        role
        query
        expiresAt
        lastUsed {
          time
        }
      }
    }
  }
`

// Keys expiring within this many days are flagged so the owner can ask for a renewal in time.
const expiringSoonDays = 14

function expiryWarning(expiresAt: string): React.ReactNode {
  const expires = DateTime.fromISO(expiresAt)
  const now = DateTime.now()
  if (expires < now) {
    return (
      <Warning
        message={'This key expired ' + expires.toRelative()}
        placement='top'
      />
    )
  }
  if (expires < now.plus({ days: expiringSoonDays })) {
    return (
      <Warning
        message={'This key expires ' + expires.toRelative()}
        placement='top'
      />
    )
  }
  return null
}

// UserAPIKeyList shows the GraphQL API keys owned by a user. It is read-only:
// keys are created and managed by admins.
export default function UserAPIKeyList(props: {
  userID: string
}): React.JSX.Element {
  const [showQuery, setShowQuery] = useState<GQLAPIKey | null>(null)
  const [{ data, error }] = useQuery({
    query,
    variables: { userID: props.userID },
  })

  if (error) return <GenericError error={error.message} />
  if (!data) return <Spinner />

  const keys: GQLAPIKey[] = [...(data.user?.gqlAPIKeys ?? [])].sort(
    (a: GQLAPIKey, b: GQLAPIKey) => a.name.localeCompare(b.name),
  )

  return (
    <React.Fragment>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Typography variant='body2' color='textSecondary'>
            API keys are created by GoAlert admins. Contact an admin to request
            a new key, renew one, or revoke one you no longer need.
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <Card>
            <CompList emptyMessage='No API keys'>
              {keys.map((k) => {
                const expired = DateTime.fromISO(k.expiresAt) < DateTime.now()
                return (
                  <CompListItemText
                    key={k.id}
                    title={k.name}
                    icon={expiryWarning(k.expiresAt)}
                    alwaysShowIcon
                    subText={
                      <React.Fragment>
                        {k.description && (
                          <span style={{ display: 'block' }}>
                            {k.description}
                          </span>
                        )}
                        <span style={{ display: 'block' }}>
                          {'Role: ' + k.role + ' · '}
                          <Time
                            format='relative'
                            time={k.expiresAt}
                            prefix={expired ? 'Expired ' : 'Expires '}
                          />
                          {' · '}
                          {k.lastUsed ? (
                            <Time
                              format='relative'
                              time={k.lastUsed.time}
                              prefix='Last used '
                            />
                          ) : (
                            'Never used'
                          )}
                        </span>
                      </React.Fragment>
                    }
                    action={
                      <Button
                        variant='outlined'
                        onClick={() => setShowQuery(k)}
                      >
                        Show Query
                      </Button>
                    }
                  />
                )
              })}
            </CompList>
          </Card>
        </Grid>
      </Grid>

      {showQuery && (
        <AdminAPIKeyShowQueryDialog
          apiKey={showQuery}
          onClose={() => setShowQuery(null)}
        />
      )}
    </React.Fragment>
  )
}
