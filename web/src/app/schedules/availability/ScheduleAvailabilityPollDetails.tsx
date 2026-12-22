import React, { useState } from 'react'
import { gql, useMutation, useQuery } from 'urql'
import { useLocation } from 'wouter'
import {
  Alert,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Chip,
  Grid,
  Typography,
} from '@mui/material'
import FormDialog from '../../dialogs/FormDialog'
import { GenericError, ObjectNotFound } from '../../error-pages'
import { nonFieldErrors, fieldErrors } from '../../util/errutil'
import { useSessionInfo } from '../../util/RequireConfig'
import { Time } from '../../util/Time'
import { useScheduleTZ } from '../useScheduleTZ'
import ScheduleAvailabilityGrid, {
  GridResponse,
  GridShift,
} from './ScheduleAvailabilityGrid'
import ScheduleAvailabilityResponseCard from './ScheduleAvailabilityResponseCard'
import {
  fmtFull,
  fmtRange,
  pollStatus,
  pollStatusLabel,
  suggestAssignments,
} from './util'

const query = gql`
  query ScheduleAvailabilityPoll($id: ID!) {
    scheduleAvailabilityPoll(id: $id) {
      id
      scheduleID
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
        assignedUserID
      }
      responses {
        userID
        user {
          id
          name
        }
        respondedAt
        comment
        availableShiftIDs
      }
    }
  }
`

const applyMutation = gql`
  mutation ($input: ApplyScheduleAvailabilityPollInput!) {
    applyScheduleAvailabilityPoll(input: $input)
  }
`

const closeMutation = gql`
  mutation ($id: ID!) {
    closeScheduleAvailabilityPoll(id: $id)
  }
`

const deleteMutation = gql`
  mutation ($id: ID!) {
    deleteScheduleAvailabilityPoll(id: $id)
  }
`

const mutationContext = {
  additionalTypenames: ['Schedule', 'ScheduleAvailabilityPoll'],
}

interface PollShift extends GridShift {
  assignedUserID?: string | null
}

interface Poll {
  id: string
  scheduleID: string
  note: string
  respondBy?: string | null
  createdAt: string
  closedAt?: string | null
  appliedAt?: string | null
  createdBy?: { id: string; name: string } | null
  shifts: PollShift[]
  responses: GridResponse[]
}

export type ScheduleAvailabilityPollDetailsProps = {
  scheduleID: string
  pollID: string
}

export default function ScheduleAvailabilityPollDetails({
  scheduleID,
  pollID,
}: ScheduleAvailabilityPollDetailsProps): JSX.Element {
  const { zone } = useScheduleTZ(scheduleID)
  const { userID } = useSessionInfo()
  const [, navigate] = useLocation()

  const [picks, setPicks] = useState<Record<string, string>>({})
  const [dialog, setDialog] = useState<'apply' | 'close' | 'delete' | null>(
    null,
  )

  const [q] = useQuery<{ scheduleAvailabilityPoll: Poll | null }>({
    query,
    variables: { id: pollID },
  })
  const [applyStatus, commitApply] = useMutation(applyMutation)
  const [closeStatus, commitClose] = useMutation(closeMutation)
  const [deleteStatus, commitDelete] = useMutation(deleteMutation)

  if (q.error) return <GenericError error={q.error.message} />
  const poll = q.data?.scheduleAvailabilityPoll
  if (!poll || poll.scheduleID !== scheduleID) {
    return <ObjectNotFound type='availability poll' />
  }

  const status = pollStatus(poll)
  const isOpen = status === 'open'
  const answered = poll.responses.filter((r) => r.respondedAt)
  const waiting = poll.responses.filter((r) => !r.respondedAt)
  const myResponse = poll.responses.find((r) => r.userID === userID)

  // once applied, show what was applied instead of the working picks
  const shownPicks: Record<string, string> = isOpen
    ? picks
    : Object.fromEntries(
        poll.shifts
          .filter((s) => s.assignedUserID)
          .map((s) => [s.id, s.assignedUserID as string]),
      )

  const pickedCount = poll.shifts.filter((s) => picks[s.id]).length
  const unavailablePicks = poll.shifts.filter((s) => {
    const r = poll.responses.find((r) => r.userID === picks[s.id])
    return r && !r.availableShiftIDs.includes(s.id)
  }).length
  const range = fmtRange(poll.shifts, zone)
  const firstStart = fmtFull(poll.shifts[0].start, zone)
  const lastEnd = fmtFull(poll.shifts[poll.shifts.length - 1].end, zone)

  return (
    <React.Fragment>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card>
            <CardHeader
              title={`${range} (${poll.shifts.length} ${
                poll.shifts.length === 1 ? 'shift' : 'shifts'
              })`}
              titleTypographyProps={{ variant: 'h5', component: 'h2' }}
              subheader={
                <React.Fragment>
                  {poll.createdBy
                    ? `Asked by ${poll.createdBy.name} `
                    : 'Asked '}
                  <Time time={poll.createdAt} format='relative' />
                  {isOpen && poll.respondBy && (
                    <React.Fragment>
                      {' · '}answer by{' '}
                      <Time time={poll.respondBy} zone={zone} />
                    </React.Fragment>
                  )}
                </React.Fragment>
              }
              action={
                <Chip
                  color={
                    status === 'open'
                      ? 'primary'
                      : status === 'applied'
                        ? 'success'
                        : 'default'
                  }
                  label={pollStatusLabel[status]}
                  data-cy='availability-status'
                />
              }
            />
            <CardContent sx={{ pt: 0 }}>
              <Typography variant='body2' color='textSecondary'>
                {firstStart} until {lastEnd} ({zone})
              </Typography>
              {poll.note && (
                <Typography sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                  {poll.note}
                </Typography>
              )}
            </CardContent>
            <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
              {isOpen && (
                <Button onClick={() => setDialog('close')}>Close Poll</Button>
              )}
              <Button color='error' onClick={() => setDialog('delete')}>
                Delete
              </Button>
            </CardActions>
          </Card>
        </Grid>

        {isOpen && myResponse && (
          <Grid item xs={12} lg={4}>
            <ScheduleAvailabilityResponseCard
              pollID={poll.id}
              zone={zone}
              shifts={poll.shifts}
              response={myResponse}
            />
          </Grid>
        )}

        <Grid item xs={12} lg={isOpen && myResponse ? 8 : 12}>
          <Card>
            <CardHeader
              title='Answers'
              titleTypographyProps={{ variant: 'h6', component: 'h3' }}
              subheader={
                `${answered.length} of ${poll.responses.length} answered` +
                (waiting.length > 0 && waiting.length <= 5
                  ? `, waiting for ${waiting
                      .map((r) => r.user?.name ?? 'Unknown User')
                      .join(', ')}`
                  : '')
              }
            />
            <ScheduleAvailabilityGrid
              zone={zone}
              shifts={poll.shifts}
              responses={poll.responses}
              picks={shownPicks}
              onChange={isOpen ? setPicks : undefined}
              disabled={applyStatus.fetching}
            />
            {isOpen && (
              <React.Fragment>
                <CardContent>
                  <Typography variant='body2' color='textSecondary'>
                    Select one user for each shift, then apply. A check mark
                    means the user can cover that shift.
                  </Typography>
                  {unavailablePicks > 0 && (
                    <Alert severity='warning' sx={{ mt: 2 }}>
                      {unavailablePicks === 1
                        ? '1 shift is assigned to a user who did not mark it as available.'
                        : `${unavailablePicks} shifts are assigned to users who did not mark them as available.`}
                    </Alert>
                  )}
                </CardContent>
                <CardActions
                  sx={{
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    px: 2,
                    pb: 2,
                  }}
                >
                  <Typography variant='body2' data-cy='availability-picked'>
                    {pickedCount} of {poll.shifts.length} shifts assigned
                  </Typography>
                  <div>
                    <Button onClick={() => setPicks({})}>Clear</Button>
                    <Button
                      variant='outlined'
                      sx={{ mx: 1 }}
                      onClick={() =>
                        setPicks(
                          suggestAssignments(poll.shifts, poll.responses),
                        )
                      }
                    >
                      Suggest
                    </Button>
                    <Button
                      variant='contained'
                      disabled={pickedCount !== poll.shifts.length}
                      onClick={() => setDialog('apply')}
                    >
                      Apply to Schedule
                    </Button>
                  </div>
                </CardActions>
              </React.Fragment>
            )}
            {status === 'applied' && (
              <CardContent>
                <Typography variant='body2' color='textSecondary'>
                  Applied to the schedule as a temporary schedule{' '}
                  <Time time={poll.appliedAt} format='relative' />.
                </Typography>
              </CardContent>
            )}
          </Card>
        </Grid>
      </Grid>

      {dialog === 'apply' && (
        <FormDialog
          title='Apply to Schedule?'
          confirm
          subTitle={`This creates a temporary schedule from ${firstStart} until ${lastEnd} with the selected users, replacing anything else scheduled in that time. The poll is then closed.`}
          loading={applyStatus.fetching}
          errors={[
            ...nonFieldErrors(applyStatus.error),
            ...fieldErrors(applyStatus.error),
          ]}
          onClose={() => setDialog(null)}
          onSubmit={() =>
            commitApply(
              {
                input: {
                  pollID: poll.id,
                  assignments: poll.shifts.map((s) => ({
                    shiftID: s.id,
                    userID: picks[s.id],
                  })),
                },
              },
              mutationContext,
            ).then((result) => {
              if (!result.error) setDialog(null)
            })
          }
        />
      )}
      {dialog === 'close' && (
        <FormDialog
          title='Close Poll?'
          confirm
          subTitle='No more answers will be accepted and the poll can no longer be applied. The schedule is not changed.'
          loading={closeStatus.fetching}
          errors={nonFieldErrors(closeStatus.error)}
          onClose={() => setDialog(null)}
          onSubmit={() =>
            commitClose({ id: poll.id }, mutationContext).then((result) => {
              if (!result.error) setDialog(null)
            })
          }
        />
      )}
      {dialog === 'delete' && (
        <FormDialog
          title='Delete Poll?'
          confirm
          subTitle='The poll and all of its answers will be deleted. The schedule is not changed.'
          loading={deleteStatus.fetching}
          errors={nonFieldErrors(deleteStatus.error)}
          onClose={() => setDialog(null)}
          onSubmit={() =>
            commitDelete({ id: poll.id }, mutationContext).then((result) => {
              if (!result.error) {
                navigate(`/schedules/${scheduleID}/availability`)
              }
            })
          }
        />
      )}
    </React.Fragment>
  )
}
