import React, { useState } from 'react'
import { gql, useMutation } from 'urql'
import {
  Alert,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Checkbox,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
} from '@mui/material'
import { fmtFull } from './util'

const mutation = gql`
  mutation ($input: SetScheduleAvailabilityResponseInput!) {
    setScheduleAvailabilityResponse(input: $input)
  }
`

export const MAX_COMMENT_LEN = 255

export type ScheduleAvailabilityResponseCardProps = {
  pollID: string
  zone: string
  shifts: ReadonlyArray<{ id: string; start: string; end: string }>
  response: {
    respondedAt?: string | null
    comment: string
    availableShiftIDs: ReadonlyArray<string>
  }
}

/*
 * ScheduleAvailabilityResponseCard lets the current user answer an open poll.
 */
export default function ScheduleAvailabilityResponseCard(
  props: ScheduleAvailabilityResponseCardProps,
): JSX.Element {
  const [selected, setSelected] = useState<ReadonlyArray<string>>(
    props.response.availableShiftIDs,
  )
  const [comment, setComment] = useState(props.response.comment)
  const [saved, setSaved] = useState(false)
  const [{ fetching, error }, commit] = useMutation(mutation)

  const toggle = (id: string): void => {
    setSaved(false)
    setSelected(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id],
    )
  }

  return (
    <Card data-cy='availability-response'>
      <CardHeader
        title='Which shifts can you cover?'
        titleTypographyProps={{ variant: 'h6', component: 'h3' }}
        subheader={
          props.response.respondedAt
            ? `${selected.length} of ${props.shifts.length} selected`
            : 'You have not answered yet.'
        }
      />
      <List dense disablePadding>
        {props.shifts.map((shift) => (
          <ListItem key={shift.id} disablePadding>
            <ListItemButton
              disabled={fetching}
              onClick={() => toggle(shift.id)}
            >
              <ListItemIcon>
                <Checkbox
                  edge='start'
                  tabIndex={-1}
                  disableRipple
                  checked={selected.includes(shift.id)}
                  inputProps={{
                    'aria-label': `Available ${fmtFull(shift.start, props.zone)}`,
                  }}
                />
              </ListItemIcon>
              <ListItemText
                primary={fmtFull(shift.start, props.zone)}
                secondary={`until ${fmtFull(shift.end, props.zone)}`}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      <CardContent>
        <TextField
          fullWidth
          multiline
          label='Comment (optional)'
          name='comment'
          value={comment}
          disabled={fetching}
          inputProps={{ maxLength: MAX_COMMENT_LEN }}
          onChange={(e) => {
            setSaved(false)
            setComment(e.target.value)
          }}
        />
        {error && (
          <Alert severity='error' sx={{ mt: 2 }}>
            {error.message.replace(/^\[GraphQL\] /, '')}
          </Alert>
        )}
        {saved && !error && (
          <Alert severity='success' sx={{ mt: 2 }}>
            Your answer was saved. You can change it until the poll is closed.
          </Alert>
        )}
      </CardContent>
      <CardActions sx={{ justifyContent: 'flex-end', px: 2, pb: 2 }}>
        <Button
          variant='contained'
          disabled={fetching}
          onClick={() =>
            commit(
              {
                input: {
                  pollID: props.pollID,
                  availableShiftIDs: selected,
                  comment,
                },
              },
              { additionalTypenames: ['Schedule', 'ScheduleAvailabilityPoll'] },
            ).then((result) => setSaved(!result.error))
          }
        >
          Save Answer
        </Button>
      </CardActions>
    </Card>
  )
}
