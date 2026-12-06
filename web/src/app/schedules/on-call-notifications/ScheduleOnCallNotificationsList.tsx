import React, { Suspense, useState } from 'react'
import OtherActions from '../../util/OtherActions'
import { onCallRuleSummary } from './util'
import ScheduleOnCallNotificationsDeleteDialog from './ScheduleOnCallNotificationsDeleteDialog'
import CreateFAB from '../../lists/CreateFAB'
import { useIsWidthDown } from '../../util/useWidth'
import { gql, useQuery } from 'urql'
import { Schedule } from '../../../schema'
import { DestinationAvatar } from '../../util/DestinationAvatar'
import ScheduleOnCallNotificationsCreateDialog from './ScheduleOnCallNotificationsCreateDialog'
import ScheduleOnCallNotificationsEditDialog from './ScheduleOnCallNotificationsEditDialog'
import CompList from '../../lists/CompList'
import { CompListItemText } from '../../lists/CompListItems'
import { Button, Card, Tooltip, Typography } from '../../ui'
import { Add, Error } from '../../icons'

export type ScheduleOnCallNotificationsListProps = {
  scheduleID: string
}

const query = gql`
  query ScheduleNotifications($scheduleID: ID!) {
    schedule(id: $scheduleID) {
      id
      timeZone
      onCallNotificationRules {
        id
        time
        weekdayFilter
        dest {
          displayInfo {
            ... on DestinationDisplayInfo {
              text
              iconURL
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
`

export default function ScheduleOnCallNotificationsList({
  scheduleID,
}: ScheduleOnCallNotificationsListProps): JSX.Element {
  const [createRule, setCreateRule] = useState(false)
  const [editRuleID, setEditRuleID] = useState('')
  const [deleteRuleID, setDeleteRuleID] = useState('')
  const isMobile = useIsWidthDown('md')

  const [q] = useQuery<{ schedule: Schedule }>({
    query,
    variables: { scheduleID },
  })

  if (q.error || !q.data) {
    return (
      <Card>
        <CompList
          note={
            <Typography
              component='p'
              variant='subtitle1'
              className='flex text-err'
            >
              <Tooltip title={q.error?.message}>
                <Error />
              </Tooltip>
              &nbsp;
              <span>Error loading notification rules.</span>
            </Typography>
          }
        />
      </Card>
    )
  }

  const schedule = q.data.schedule
  const timeZone = schedule.timeZone

  return (
    <React.Fragment>
      <Card>
        <CompList
          note={`Showing times for schedule in ${timeZone}.`}
          emptyMessage='No notification rules.'
          hideActionOnMobile
          action={
            <Button
              size='small'
              onClick={() => setCreateRule(true)}
              startIcon={<Add />}
            >
              Create Notification Rule
            </Button>
          }
        >
          {q.data.schedule.onCallNotificationRules.map((rule) => {
            const display = rule.dest.displayInfo
            if ('error' in display) {
              return (
                <CompListItemText
                  key={rule.id}
                  icon={<DestinationAvatar error />}
                  title={`ERROR: ${display.error}`}
                  subText={`Notifies ${onCallRuleSummary(timeZone, rule)}`}
                  action={
                    <OtherActions
                      actions={[
                        {
                          label: 'Edit',
                          onClick: () => setEditRuleID(rule.id),
                        },
                        {
                          label: 'Delete',
                          onClick: () => setDeleteRuleID(rule.id),
                        },
                      ]}
                    />
                  }
                />
              )
            }

            return (
              <CompListItemText
                key={rule.id}
                icon={
                  <DestinationAvatar
                    iconURL={display.iconURL}
                    iconAltText={display.iconAltText}
                  />
                }
                title={display.text}
                subText={'Notifies ' + onCallRuleSummary(timeZone, rule)}
                action={
                  <OtherActions
                    actions={[
                      {
                        label: 'Edit',
                        onClick: () => setEditRuleID(rule.id),
                      },
                      {
                        label: 'Delete',
                        onClick: () => setDeleteRuleID(rule.id),
                      },
                    ]}
                  />
                }
              />
            )
          })}
        </CompList>
      </Card>
      {isMobile && (
        <CreateFAB
          onClick={() => setCreateRule(true)}
          title='Create Notification Rule'
        />
      )}
      <Suspense>
        {createRule && (
          <ScheduleOnCallNotificationsCreateDialog
            scheduleID={scheduleID}
            onClose={() => setCreateRule(false)}
          />
        )}
        {editRuleID && (
          <ScheduleOnCallNotificationsEditDialog
            scheduleID={scheduleID}
            ruleID={editRuleID}
            onClose={() => setEditRuleID('')}
          />
        )}
        {deleteRuleID && (
          <ScheduleOnCallNotificationsDeleteDialog
            scheduleID={scheduleID}
            ruleID={deleteRuleID}
            onClose={() => setDeleteRuleID('')}
          />
        )}
      </Suspense>
    </React.Fragment>
  )
}
