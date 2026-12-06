import React, { useState, useRef, Suspense } from 'react'
import { useMutation, gql } from 'urql'
import {
  Alert,
  Checkbox,
  DialogContentText,
  Divider,
  MenuItem,
  TextField,
  Typography,
} from '../../ui'
import { DateTime, Duration, Interval } from 'luxon'
import _ from 'lodash'
import { fieldErrors, nonFieldErrors } from '../../util/errutil'
import FormDialog from '../../dialogs/FormDialog'
import { inferDuration, Shift, TempSchedValue } from './sharedUtils'
import { FormContainer, FormField } from '../../forms'
import TempSchedAddNewShift from './TempSchedAddNewShift'
import { isISOAfter, parseInterval } from '../../util/shifts'
import { useScheduleTZ } from '../useScheduleTZ'
import TempSchedShiftsList from './TempSchedShiftsList'
import { ISODateTimePicker } from '../../util/ISOPickers'
import { getCoverageGapItems } from './shiftsListUtil'
import { fmtLocal } from '../../util/timeFormat'
import { ensureInterval } from '../timeUtil'
import TempSchedConfirmation from './TempSchedConfirmation'

const mutation = gql`
  mutation ($input: SetTemporaryScheduleInput!) {
    setTemporarySchedule(input: $input)
  }
`

function shiftEquals(a: Shift, b: Shift): boolean {
  return a.start === b.start && a.end === b.end && a.userID === b.userID
}

type TempScheduleDialogProps = {
  onClose: () => void
  scheduleID: string
  value: TempSchedValue
  edit?: boolean
}

const clampForward = (nowISO: string, iso: string): string => {
  if (!iso) return ''

  const now = DateTime.fromISO(nowISO)
  const dt = DateTime.fromISO(iso)
  if (dt < now) {
    return now.toISO()
  }
  return iso
}

interface DurationValues {
  dur: number
  ivl: string
}

export default function TempSchedDialog({
  onClose,
  scheduleID,
  value: _value,
  edit = false,
}: TempScheduleDialogProps): JSX.Element {
  const { q, zone, isLocalZone } = useScheduleTZ(scheduleID)
  const [now] = useState(DateTime.utc().startOf('minute').toISO())
  const [showForm, setShowForm] = useState(false)

  let defaultShiftDur = {} as DurationValues

  const getDurValues = (dur: Duration): DurationValues => {
    if (!dur) return { ivl: 'days', dur: 1 }
    if (dur.hours < 24 && dur.days < 1)
      return { ivl: 'hours', dur: Math.ceil(dur.hours) }
    if (dur.days < 7) return { ivl: 'days', dur: Math.ceil(dur.days) }

    return { ivl: 'weeks', dur: Math.ceil(dur.weeks) }
  }

  if (edit && _value.shifts.length > 0) {
    // if editing infer shift duration
    defaultShiftDur = getDurValues(inferDuration(_value.shifts))
  } else {
    defaultShiftDur = getDurValues(_value?.shiftDur as Duration)
  }

  const [durValues, setDurValues] = useState<DurationValues>(defaultShiftDur)

  const [value, setValue] = useState({
    start: clampForward(now, _value.start),
    end: _value.end,
    clearStart: edit ? _value.start : null,
    clearEnd: edit ? _value.end : null,
    shifts: _value.shifts
      .map((s) =>
        _.pick(s, 'start', 'end', 'userID', 'truncated', 'displayStart'),
      )
      .filter((s) => {
        if (DateTime.fromISO(s.end) > DateTime.fromISO(now)) {
          s.displayStart = s.start
          s.start = clampForward(now, s.start)
        }
        return true
      }),
    shiftDur:
      _value.shiftDur ||
      Duration.fromObject({ [durValues.ivl]: durValues.dur }),
  })
  const startDT = DateTime.fromISO(value.start, { zone })
  const [shift, setShift] = useState<Shift>({
    start: startDT.toISO(),
    end: startDT.plus(value.shiftDur).toISO(),
    userID: '',
    truncated: false,
  })
  const [allowNoCoverage, setAllowNoCoverage] = useState(false)
  const [submitAttempt, setSubmitAttempt] = useState(false) // helps with error messaging on step 1
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const [{ fetching, error }, commit] = useMutation(mutation)

  function validate(): Error | null {
    if (isISOAfter(value.start, value.end)) {
      return new Error('Start date/time cannot be after end date/time.')
    }
    return null
  }

  const hasInvalidShift = (() => {
    if (q.loading) return false
    const schedInterval = parseInterval(value, zone)
    return value.shifts.some(
      (s) =>
        DateTime.fromISO(s.end) > DateTime.fromISO(now) &&
        !schedInterval.engulfs(parseInterval(s, zone)),
    )
  })()

  const shiftErrors = hasInvalidShift
    ? [
        {
          message:
            'One or more shifts extend beyond the start and/or end of this temporary schedule',
        },
      ]
    : []

  function handleCoverageGapClick(coverageGap: Interval): void {
    if (!showForm) setShowForm(true)

    const nextStart = coverageGap?.start
    const nextEnd = nextStart.plus(value.shiftDur)

    setShift({
      userID: shift?.userID ?? '',
      truncated: !!shift?.truncated,
      start: nextStart.toISO(),
      end: nextEnd.toISO(),
    })
  }

  const hasCoverageGaps = (() => {
    if (q.loading) return false
    if (!value.shifts || value.shifts.length === 0) return true

    const schedInterval = parseInterval(value, zone)
    return (
      getCoverageGapItems(
        schedInterval,
        value.shiftDur,
        value.shifts,
        zone,
        handleCoverageGapClick,
      ).length > 0
    )
  })()

  const shiftListRef = useRef<HTMLDivElement | null>(null)

  const handleNext = (): void => {
    if (hasCoverageGaps && !allowNoCoverage) {
      setSubmitAttempt(true)
      // Scroll to show gap in coverage error on top of shift list
      if (shiftListRef?.current) {
        shiftListRef.current.scrollIntoView({ behavior: 'smooth' })
      }
    } else {
      setSubmitSuccess(true)
    }
  }
  const handleBack = (): void => {
    setSubmitAttempt(false)
    setSubmitSuccess(false)
  }
  const handleSubmit = (): void => {
    if (hasCoverageGaps && !allowNoCoverage) {
      setSubmitAttempt(true)
      // Scroll to show gap in coverage error on top of shift list
      if (shiftListRef?.current) {
        shiftListRef.current.scrollIntoView({ behavior: 'smooth' })
      }
    } else {
      commit(
        {
          input: {
            start: value.start,
            end: value.end,
            clearStart: value.clearStart,
            clearEnd: value.clearEnd,
            shifts: value.shifts
              .map((s) => _.pick(s, 'start', 'end', 'userID'))
              .filter((s) => {
                // clamp/filter out shifts that are in the past
                if (DateTime.fromISO(s.end) <= DateTime.fromISO(now)) {
                  return false
                }

                s.start = clampForward(now, s.start)
                return true
              }),
            scheduleID,
          },
        },
        { additionalTypenames: ['Schedule'] },
      ).then((result) => {
        if (!result.error) {
          onClose()
        }
      })
    }
  }

  const nonFieldErrs = nonFieldErrors(error).map((e) => ({
    message: e.message,
  }))
  const fieldErrs = fieldErrors(error).map((e) => ({
    message: `${e.field}: ${e.message}`,
  }))
  const noCoverageErrs =
    submitSuccess && hasCoverageGaps && !allowNoCoverage
      ? [new Error('This temporary schedule has gaps in coverage.')]
      : []
  const errs = nonFieldErrs
    .concat(fieldErrs)
    .concat(shiftErrors)
    .concat(noCoverageErrs)

  return (
    <FormDialog
      fullHeight
      maxWidth='lg'
      title={edit ? 'Edit a Temporary Schedule' : 'Define a Temporary Schedule'}
      onClose={onClose}
      onSubmit={handleSubmit}
      disableSubmit={edit && !submitSuccess}
      onNext={edit ? handleNext : null}
      disableNext={edit && submitSuccess}
      onBack={edit && submitSuccess ? handleBack : null}
      loading={fetching}
      errors={errs}
      disableBackdropClose
      form={
        <Suspense>
          <FormContainer
            optionalLabels
            disabled={fetching}
            value={value}
            onChange={(newValue: TempSchedValue) => {
              setValue({ ...value, ...ensureInterval(value, newValue) })
            }}
          >
            {(edit && submitSuccess && !hasCoverageGaps) ||
            (edit && submitSuccess && hasCoverageGaps && allowNoCoverage) ? (
              <TempSchedConfirmation value={value} scheduleID={scheduleID} />
            ) : (
              <div className='flex h-full flex-col justify-between md:flex-row'>
                {/* left pane */}
                <div className='flex w-full min-w-0 flex-col gap-4 md:w-1/2'>
                  <DialogContentText className='mb-0'>
                    The schedule will be exactly as configured here for the
                    entire duration (ignoring all assignments and overrides).
                  </DialogContentText>

                  <p className='text-sm text-ink-soft italic'>
                    Times shown in schedule timezone ({zone})
                  </p>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <FormField
                      fullWidth
                      component={ISODateTimePicker}
                      required
                      name='start'
                      label='Schedule Start'
                      min={now}
                      max={DateTime.fromISO(now, { zone })
                        .plus({ year: 1 })
                        .toISO()}
                      softMax={value.end}
                      softMaxLabel='Must be before end time.'
                      softMin={DateTime.fromISO(value.end)
                        .plus({ month: -3 })
                        .toISO()}
                      softMinLabel='Must be within 3 months of end time.'
                      validate={() => validate()}
                      timeZone={zone}
                      disabled={q.loading}
                      hint={isLocalZone ? '' : fmtLocal(value.start)}
                    />
                    <FormField
                      fullWidth
                      component={ISODateTimePicker}
                      required
                      name='end'
                      label='Schedule End'
                      min={now}
                      softMin={value.start}
                      softMinLabel='Must be after start time.'
                      softMax={DateTime.fromISO(value.start)
                        .plus({ month: 3 })
                        .toISO()}
                      softMaxLabel='Must be within 3 months of start time.'
                      validate={() => validate()}
                      timeZone={zone}
                      disabled={q.loading}
                      hint={isLocalZone ? '' : fmtLocal(value.end)}
                    />
                  </div>

                  <FormContainer
                    value={durValues}
                    onChange={(newValue: DurationValues) => {
                      setDurValues({ ...durValues, ...newValue })
                      setValue({
                        ...value,
                        shiftDur: Duration.fromObject({
                          [newValue.ivl]: newValue.dur,
                        }),
                      })
                    }}
                  >
                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                      <FormField
                        fullWidth
                        component={TextField}
                        type='number'
                        name='dur'
                        min={1}
                        label='Shift Duration'
                        validate={() => validate()}
                        disabled={q.loading}
                      />
                      <FormField
                        fullWidth
                        component={TextField}
                        name='ivl'
                        select
                        label='Shift Interval'
                        validate={() => validate()}
                        disabled={q.loading}
                      >
                        <MenuItem value='hours'>Hour</MenuItem>
                        <MenuItem value='days'>Day</MenuItem>
                        <MenuItem value='weeks'>Week</MenuItem>
                      </FormField>
                    </div>
                  </FormContainer>

                  <Divider />

                  <div className='sticky top-0'>
                    <TempSchedAddNewShift
                      value={value}
                      onChange={(shifts: Shift[]) =>
                        setValue({ ...value, shifts })
                      }
                      scheduleID={scheduleID}
                      showForm={showForm}
                      setShowForm={setShowForm}
                      shift={shift}
                      setShift={setShift}
                    />
                  </div>
                </div>

                {/* right pane */}
                <div className='mt-4 flex w-full min-w-0 flex-col gap-4 overflow-hidden md:mt-0 md:w-1/2 md:pl-4'>
                  <div ref={shiftListRef}>
                    <Typography
                      variant='subtitle1'
                      component='h3'
                      className='text-[1.15rem]'
                    >
                      Shifts
                    </Typography>

                    {submitAttempt && hasCoverageGaps && (
                      <Alert
                        severity='error'
                        className='my-2'
                        title='Gaps in coverage'
                      >
                        <p className='ga-help mt-0'>
                          There are gaps in coverage. During these gaps, nobody
                          on the schedule will receive alerts. If you still want
                          to proceed, check the box below and retry.
                        </p>
                        <Checkbox
                          label='Allow gaps in coverage'
                          data-cy='no-coverage-checkbox'
                          checked={allowNoCoverage}
                          onChange={(e) => {
                            setSubmitSuccess(false)
                            setAllowNoCoverage(e.target.checked)
                          }}
                          name='allowCoverageGaps'
                        />
                      </Alert>
                    )}

                    {DateTime.fromISO(value.start) >
                      DateTime.utc().minus({ hour: 1 }) || edit ? null : (
                      <Alert
                        severity='warning'
                        className='my-2'
                        title='Start time occurs in the past'
                      >
                        <p className='ga-help mt-0'>
                          Any shifts or changes made to shifts in the past will
                          be ignored when submitting.
                        </p>
                        <Checkbox
                          label='Allow gaps in coverage'
                          data-cy='no-coverage-checkbox'
                          checked={allowNoCoverage}
                          onChange={(e) => setAllowNoCoverage(e.target.checked)}
                          name='allowCoverageGaps'
                        />
                      </Alert>
                    )}

                    <TempSchedShiftsList
                      scheduleID={scheduleID}
                      value={value.shifts}
                      shiftDur={value.shiftDur}
                      start={value.start}
                      end={value.end}
                      onRemove={(shift: Shift) => {
                        setValue({
                          ...value,
                          shifts: value.shifts.filter(
                            (s) => !shiftEquals(shift, s),
                          ),
                        })
                      }}
                      edit={edit}
                      handleCoverageGapClick={handleCoverageGapClick}
                    />
                  </div>
                </div>
              </div>
            )}
          </FormContainer>
        </Suspense>
      }
    />
  )
}
