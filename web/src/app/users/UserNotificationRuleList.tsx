import React, { useState, ReactNode, Suspense } from 'react'
import { gql, useQuery } from 'urql'
import { Button, Card, CardHeader, IconButton } from '../ui'
import { Add, Delete } from '../icons'
import { formatNotificationRule, sortNotificationRules } from './util'
import UserNotificationRuleDeleteDialog from './UserNotificationRuleDeleteDialog'
import UserNotificationRuleCreateDialog from './UserNotificationRuleCreateDialog'
import { useIsWidthDown } from '../util/useWidth'
import { ObjectNotFound, GenericError } from '../error-pages'
import { User } from '../../schema'
import CompList from '../lists/CompList'
import { CompListItemText } from '../lists/CompListItems'

const query = gql`
  query nrList($id: ID!) {
    user(id: $id) {
      id
      contactMethods {
        id
      }
      notificationRules {
        id
        delayMinutes
        contactMethod {
          id
          name
          dest {
            type
            displayInfo {
              ... on DestinationDisplayInfo {
                text
                iconAltText
              }
              ... on DestinationDisplayInfoError {
                error
              }
            }
          }
        }
      }
    }
  }
`

export default function UserNotificationRuleList(props: {
  userID: string
  readOnly: boolean
}): ReactNode {
  const mobile = useIsWidthDown('md')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [deleteID, setDeleteID] = useState<string | null>(null)

  const [{ data, error }] = useQuery({
    query,
    variables: { id: props.userID },
  })

  if (data && !data.user)
    return <ObjectNotFound type='notifcation rules list' />
  if (error) return <GenericError error={error.message} />

  const { user }: { user: User } = data

  return (
    <div className='w-full'>
      <Card>
        <CardHeader
          className='pb-0 m-0'
          component='h2'
          title='Notification Rules'
          action={
            !mobile ? (
              <Button
                title='Add Notification Rule'
                variant='contained'
                onClick={(): void => setShowAddDialog(true)}
                startIcon={<Add />}
                disabled={user?.contactMethods.length === 0}
              >
                Add Rule
              </Button>
            ) : null
          }
        />
        <CompList
          data-cy='notification-rules'
          emptyMessage='No notification rules'
        >
          {sortNotificationRules(user?.notificationRules ?? []).map((nr) => {
            let info = null
            if (nr.contactMethod) {
              const formattedValue =
                nr.contactMethod.dest.displayInfo.text || 'Unknown Label'
              const name = nr.contactMethod.name || 'Unknown User'
              const type =
                nr.contactMethod.dest.displayInfo.iconAltText || 'Unknown Type'
              info = {
                type,
                name,
                formattedValue,
              }
            }
            return (
              <CompListItemText
                key={nr.id}
                title={formatNotificationRule(nr.delayMinutes, info)}
                action={
                  props.readOnly ? null : (
                    <IconButton
                      aria-label='Delete notification rule'
                      onClick={(): void => setDeleteID(nr.id)}
                      color='secondary'
                    >
                      <Delete />
                    </IconButton>
                  )
                }
              />
            )
          })}
        </CompList>
      </Card>
      <Suspense>
        {showAddDialog && (
          <UserNotificationRuleCreateDialog
            userID={props.userID}
            onClose={(): void => setShowAddDialog(false)}
          />
        )}
        {deleteID && (
          <UserNotificationRuleDeleteDialog
            ruleID={deleteID}
            onClose={(): void => setDeleteID(null)}
          />
        )}
      </Suspense>
    </div>
  )
}
