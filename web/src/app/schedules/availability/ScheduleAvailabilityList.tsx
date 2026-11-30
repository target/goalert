import React, { Suspense, useState } from 'react'
import { gql, useQuery } from 'urql'
import { Button, Card, Chip, Grid } from '@mui/material'
import { Add } from '@mui/icons-material'
import CompList from '../../lists/CompList'
import { CompListItemNav } from '../../lists/CompListItems'
import CreateFAB from '../../lists/CreateFAB'
import { GenericError, ObjectNotFound } from '../../error-pages'
import { useIsWidthDown } from '../../util/useWidth'
import { Time } from '../../util/Time'
import ScheduleAvailabilityCreateDialog from './ScheduleAvailabilityCreateDialog'
import { fmtRange, pollStatus, pollStatusLabel, PollStatus } from './util'

const query = gql`
  query ScheduleAvailabilityPolls($id: ID!) {
    schedule(id: $id) {
      id
      timeZone
      availabilityPolls {
        id
        note
        respondBy
        createdAt
        closedAt
        appliedAt
        createdBy {
          id
          name
        }
        shifts {
          id
          start
          end
        }
        responses {
          userID
          respondedAt
        }
      }
    }
  }
`

const statusColor: Record<PollStatus, 'primary' | 'success' | 'default'> = {
  open: 'primary',
  applied: 'success',
  closed: 'default',
}

export type ScheduleAvailabilityListProps = {
  scheduleID: string
}

export default function ScheduleAvailabilityList({
  scheduleID,
}: ScheduleAvailabilityListProps): JSX.Element {
  const [showCreate, setShowCreate] = useState(false)
  const isMobile = useIsWidthDown('md')

  const [q] = useQuery({ query, variables: { id: scheduleID } })

  if (q.error) return <GenericError error={q.error.message} />
  if (!q.data?.schedule) return <ObjectNotFound type='schedule' />

  const zone: string = q.data.schedule.timeZone
  const polls = q.data.schedule.availabilityPolls

  return (
    <React.Fragment>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card>
            <CompList
              note='Ask users which upcoming shifts they are able to cover, then pick a user for each shift and apply the result to the schedule.'
              emptyMessage='No availability polls.'
              hideActionOnMobile
              action={
                <Button
                  variant='contained'
                  onClick={() => setShowCreate(true)}
                  startIcon={<Add />}
                >
                  Create Poll
                </Button>
              }
            >
              {polls.map(
                (poll: {
                  id: string
                  note: string
                  respondBy?: string | null
                  createdAt: string
                  closedAt?: string | null
                  appliedAt?: string | null
                  createdBy?: { id: string; name: string } | null
                  shifts: { id: string; start: string; end: string }[]
                  responses: { userID: string; respondedAt?: string | null }[]
                }) => {
                  const status = pollStatus(poll)
                  const answered = poll.responses.filter(
                    (r) => r.respondedAt,
                  ).length

                  return (
                    <CompListItemNav
                      key={poll.id}
                      url={poll.id}
                      title={`${fmtRange(poll.shifts, zone)} (${poll.shifts.length} ${
                        poll.shifts.length === 1 ? 'shift' : 'shifts'
                      })`}
                      subText={
                        <React.Fragment>
                          {answered} of {poll.responses.length} answered
                          {poll.createdBy
                            ? `, asked by ${poll.createdBy.name} `
                            : ', asked '}
                          <Time time={poll.createdAt} format='relative' />
                          {status === 'open' && poll.respondBy && (
                            <React.Fragment>
                              , answer by{' '}
                              <Time time={poll.respondBy} zone={zone} />
                            </React.Fragment>
                          )}
                        </React.Fragment>
                      }
                      action={
                        <Chip
                          size='small'
                          color={statusColor[status]}
                          label={pollStatusLabel[status]}
                        />
                      }
                    />
                  )
                },
              )}
            </CompList>
          </Card>
        </Grid>
      </Grid>
      {isMobile && (
        <CreateFAB onClick={() => setShowCreate(true)} title='Create Poll' />
      )}
      <Suspense>
        {showCreate && (
          <ScheduleAvailabilityCreateDialog
            scheduleID={scheduleID}
            onClose={() => setShowCreate(false)}
          />
        )}
      </Suspense>
    </React.Fragment>
  )
}
