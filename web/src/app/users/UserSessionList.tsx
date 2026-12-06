import React, { useState } from 'react'
import { useMutation, useQuery, CombinedError, gql } from 'urql'
import { UserSession } from '../../schema'
import Bowser from 'bowser'
import _ from 'lodash'
import FormDialog from '../dialogs/FormDialog'
import { nonFieldErrors } from '../util/errutil'
import { Time } from '../util/Time'
import { Button, Card, IconButton } from '../ui'
import { Delete } from '../icons'
import CompList from '../lists/CompList'
import { CompListItemText } from '../lists/CompListItems'

const profileQuery = gql`
  query {
    user {
      id
      sessions {
        id
        userAgent
        current
        createdAt
        lastAccessAt
      }
    }
  }
`

const byUserQuery = gql`
  query ($userID: ID!) {
    user(id: $userID) {
      id
      sessions {
        id
        userAgent
        current
        createdAt
        lastAccessAt
      }
    }
  }
`

const mutationLogoutOne = gql`
  mutation ($id: ID!) {
    deleteAll(input: [{ id: $id, type: userSession }])
  }
`

const mutationLogoutAll = gql`
  mutation {
    endAllAuthSessionsByCurrentUser
  }
`

function friendlyUAString(ua: string): string {
  if (!ua) return 'Unknown device'
  const b = Bowser.getParser(ua)

  let str
  if (b.getBrowserName()) {
    str =
      b.getBrowserName() + ' ' + (b.getBrowserVersion()?.split('.')[0] || '')
  }
  if (!str) {
    str = 'Unknown device'
  }

  if (b.getOSName()) {
    str += ' on ' + b.getOSName()
  }

  if (b.getPlatformType()) {
    str += ' (' + b.getPlatformType() + ')'
  }

  return str
}

type Session = {
  id: string
  userAgent: string
}

export type UserSessionListProps = {
  userID: string
}

export default function UserSessionList({
  userID,
}: UserSessionListProps): JSX.Element {
  // handles both logout all and logout individual sessions
  const [endSession, setEndSession] = useState<Session | 'all' | null>(null)

  let variables = {}
  if (userID) {
    variables = { userID }
  }
  const [{ data }] = useQuery({
    query: userID ? byUserQuery : profileQuery,
    variables,
  })

  const sessions: UserSession[] = _.sortBy(
    data?.user?.sessions || [],
    (s: UserSession) => (s.current ? '_' + s.lastAccessAt : s.lastAccessAt),
  ).reverse()

  const [logoutOneStatus, logoutOne] = useMutation(mutationLogoutOne)
  const [logoutAllStatus, logoutAll] = useMutation(mutationLogoutAll)

  return (
    <React.Fragment>
      <div className='flex w-full flex-col gap-4'>
        {!userID && (
          <div className='flex w-full justify-end'>
            <Button
              variant='outlined'
              data-cy='reset'
              onClick={(): void => setEndSession('all')}
            >
              Log Out Other Sessions
            </Button>
          </div>
        )}
        <div className='w-full'>
          <Card>
            <CompList emptyMessage='No active sessions'>
              {sessions.map((s) => (
                <CompListItemText
                  key={s.id}
                  title={friendlyUAString(s.userAgent)}
                  highlight={s.current}
                  action={
                    s.current ? null : (
                      <IconButton
                        onClick={(): void =>
                          setEndSession({
                            id: s.id,
                            userAgent: s.userAgent,
                          })
                        }
                        title='Log out of this session'
                        aria-label='Log out of this session'
                      >
                        <Delete />
                      </IconButton>
                    )
                  }
                  subText={
                    <Time
                      format='relative'
                      time={s.lastAccessAt}
                      prefix='Last access: '
                      min={{ minutes: 2 }}
                    />
                  }
                />
              ))}
            </CompList>
          </Card>
        </div>
      </div>

      {endSession === 'all' && (
        <FormDialog
          title='Are you sure?'
          confirm
          loading={logoutAllStatus.fetching}
          errors={nonFieldErrors(logoutAllStatus.error as CombinedError)}
          subTitle='This will log you out of all other sessions.'
          onSubmit={async (): Promise<void> => {
            const result = await logoutAll()
            if (!result.error) setEndSession(null)
          }}
          onClose={(): void => setEndSession(null)}
        />
      )}

      {endSession && endSession !== 'all' && (
        <FormDialog
          title='Are you sure?'
          confirm
          loading={logoutOneStatus.fetching}
          errors={nonFieldErrors(logoutOneStatus.error as CombinedError)}
          subTitle={`This will log you out of your "${friendlyUAString(
            endSession.userAgent,
          )}" session.`}
          onSubmit={async (): Promise<void> => {
            const result = await logoutOne({ id: (endSession as Session)?.id })
            if (!result.error) setEndSession(null)
          }}
          onClose={(): void => setEndSession(null)}
        />
      )}
    </React.Fragment>
  )
}
