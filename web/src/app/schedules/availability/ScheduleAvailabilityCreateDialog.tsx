import React, { useState } from 'react'
import { gql, useMutation } from 'urql'
import { DateTime } from 'luxon'
import {
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import FormDialog from '../../dialogs/FormDialog'
import { FormContainer, FormField } from '../../forms'
import { UserSelect } from '../../selection'
import { ISODateTimePicker } from '../../util/ISOPickers'
import { fieldErrors, nonFieldErrors } from '../../util/errutil'
import { fmtLocal } from '../../util/timeFormat'
import { useScheduleTZ } from '../useScheduleTZ'
import { fmtFull, makeShifts, MAX_SHIFTS, ShiftUnit } from './util'

const mutation = gql`
  mutation ($input: CreateScheduleAvailabilityPollInput!) {
    createScheduleAvailabilityPoll(input: $input) {
      id
    }
  }
`

interface Value {
  start: string
  shiftLength: number
  shiftUnit: ShiftUnit
  shiftCount: number
  hasRespondBy: boolean
  respondBy: string
  everyone: boolean
  userIDs: string[]
  note: string
}

// fields that are shown next to a form field, all others are shown at the top of the dialog
const formFields = ['userIDs', 'note', 'respondBy']

export type ScheduleAvailabilityCreateDialogProps = {
  scheduleID: string
  onClose: () => void
}

export default function ScheduleAvailabilityCreateDialog(
  props: ScheduleAvailabilityCreateDialogProps,
): JSX.Element {
  const { zone, isLocalZone } = useScheduleTZ(props.scheduleID)
  const [value, setValue] = useState<Value>(() => ({
    // default to the start of the next week, in the schedule's time zone
    start: DateTime.now()
      .setZone(zone)
      .plus({ weeks: 1 })
      .startOf('week')
      .set({ hour: 9 })
      .toUTC()
      .toISO() as string,
    shiftLength: 1,
    shiftUnit: 'weeks',
    shiftCount: 6,
    hasRespondBy: false,
    respondBy: '',
    everyone: true,
    userIDs: [],
    note: '',
  }))
  const [{ fetching, error }, commit] = useMutation(mutation)

  const shifts = makeShifts(
    value.start,
    value.shiftLength,
    value.shiftUnit,
    value.shiftCount,
    zone,
  )
  const fieldErrs = fieldErrors(error)

  return (
    <FormDialog
      title='New Availability Poll'
      subTitle='Ask users which upcoming shifts they are able to cover. Once they have answered, pick a user for each shift and apply the result to the schedule.'
      loading={fetching}
      errors={[
        ...nonFieldErrors(error),
        ...fieldErrs.filter((e) => !formFields.includes(e.field)),
      ]}
      disableSubmit={shifts.length === 0}
      onClose={props.onClose}
      onSubmit={() =>
        commit(
          {
            input: {
              scheduleID: props.scheduleID,
              shifts,
              userIDs: value.everyone ? null : value.userIDs,
              respondBy: value.hasRespondBy ? value.respondBy : null,
              note: value.note,
            },
          },
          { additionalTypenames: ['Schedule', 'ScheduleAvailabilityPoll'] },
        ).then((result) => {
          if (!result.error) props.onClose()
        })
      }
      form={
        <FormContainer
          optionalLabels
          disabled={fetching}
          errors={fieldErrs.filter((e) => formFields.includes(e.field))}
          value={value}
          onChange={(newValue: Value) => {
            if (newValue.hasRespondBy && !newValue.respondBy) {
              // default to a few days before the first shift, but not in the past
              newValue.respondBy = DateTime.max(
                DateTime.fromISO(newValue.start, { zone }).minus({ days: 3 }),
                DateTime.now().setZone(zone).plus({ days: 1 }).startOf('hour'),
              )
                .toUTC()
                .toISO() as string
            }
            setValue(newValue)
          }}
        >
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Typography color='textSecondary' sx={{ fontStyle: 'italic' }}>
                Times shown in schedule timezone ({zone || '...'})
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <FormField
                fullWidth
                component={ISODateTimePicker}
                timeZone={zone}
                required
                name='start'
                label='First Shift Starts'
                hint={isLocalZone ? '' : fmtLocal(value.start)}
              />
            </Grid>
            <Grid item xs={6}>
              <FormField
                fullWidth
                component={TextField}
                type='number'
                required
                name='shiftLength'
                label='Shift Length'
                min={1}
                max={365}
              />
            </Grid>
            <Grid item xs={6}>
              <FormField
                fullWidth
                component={TextField}
                select
                required
                name='shiftUnit'
                label='Unit'
              >
                <MenuItem value='days'>Days</MenuItem>
                <MenuItem value='weeks'>Weeks</MenuItem>
              </FormField>
            </Grid>
            <Grid item xs={12}>
              <FormField
                fullWidth
                component={TextField}
                type='number'
                required
                name='shiftCount'
                label='Number of Shifts'
                min={1}
                max={MAX_SHIFTS}
                hint={
                  shifts.length > 0
                    ? `Ends ${fmtFull(shifts[shifts.length - 1].end, zone)}`
                    : ''
                }
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <FormField
                    noError
                    component={Checkbox}
                    checkbox
                    name='hasRespondBy'
                  />
                }
                label='Ask for answers by a certain time'
              />
            </Grid>
            {value.hasRespondBy && (
              <Grid item xs={12}>
                <FormField
                  fullWidth
                  component={ISODateTimePicker}
                  timeZone={zone}
                  required
                  name='respondBy'
                  label='Answer By'
                  hint='Shown to the users being asked. Answers are accepted until the poll is closed.'
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <FormField
                    noError
                    component={Checkbox}
                    checkbox
                    name='everyone'
                  />
                }
                label='Ask everyone assigned to this schedule'
              />
            </Grid>
            {!value.everyone && (
              <Grid item xs={12}>
                <FormField
                  fullWidth
                  component={UserSelect}
                  multiple
                  required
                  name='userIDs'
                  label='Users to Ask'
                />
              </Grid>
            )}
            <Grid item xs={12}>
              <FormField
                fullWidth
                component={TextField}
                multiline
                name='note'
                label='Note'
              />
            </Grid>
          </Grid>
        </FormContainer>
      }
    />
  )
}
