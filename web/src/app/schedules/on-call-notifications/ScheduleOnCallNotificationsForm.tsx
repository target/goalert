import { Checkbox, TextField, Tooltip, Typography } from '../../ui'
import { DateTime } from 'luxon'
import React, { useEffect } from 'react'

import { FormContainer, FormField } from '../../forms'
import { renderMenuItem } from '../../selection/DisableableMenuItem'
import { ISOTimePicker } from '../../util/ISOPickers'
import { Time } from '../../util/Time'
import { useScheduleTZ } from '../useScheduleTZ'
import { EVERY_DAY, NO_DAY } from './util'
import { useSchedOnCallNotifyTypes } from '../../util/RequireConfig'
import { DestinationInput, WeekdayFilter } from '../../../schema'
import DestinationField from '../../selection/DestinationField'
import { Info } from '../../icons'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export type Value = {
  time: string | null
  weekdayFilter: WeekdayFilter
  dest: DestinationInput
}

interface ScheduleOnCallNotificationsFormProps {
  scheduleID: string
  value: Value
  onChange: (val: Value) => void
  disablePortal?: boolean
  disabled?: boolean

  destTypeError?: string
  destFieldErrors?: Readonly<Record<string, string>>
}

export default function ScheduleOnCallNotificationsForm(
  props: ScheduleOnCallNotificationsFormProps,
): JSX.Element {
  const { scheduleID, ...formProps } = props
  const { zone } = useScheduleTZ(scheduleID)
  const destinationTypes = useSchedOnCallNotifyTypes()
  const currentType = destinationTypes.find(
    (d) => d.type === props.value.dest.type,
  )

  const [ruleType, setRuleType] = React.useState<'on-change' | 'time-of-day'>(
    props.value.time ? 'time-of-day' : 'on-change',
  )
  const [lastTime, setLastTime] = React.useState<string | null>(
    props.value.time,
  )
  const [lastFilter, setLastFilter] = React.useState<WeekdayFilter>(
    props.value.weekdayFilter,
  )
  useEffect(() => {
    if (!props.value.time) return
    setLastTime(props.value.time)
    setLastFilter(props.value.weekdayFilter)
  }, [props.value.time, props.value.weekdayFilter])

  if (!currentType) throw new Error('invalid destination type')

  const handleRuleChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (e.target.value === 'on-change') {
      setRuleType('on-change')
      props.onChange({ ...formProps.value, time: null, weekdayFilter: NO_DAY })
      return
    }

    setRuleType('time-of-day')
    props.onChange({
      ...props.value,
      weekdayFilter: lastTime ? lastFilter : EVERY_DAY,
      time: lastTime || DateTime.fromObject({ hour: 9 }, { zone }).toISO(),
    })
  }

  return (
    <FormContainer {...formProps} optionalLabels>
      <div className='flex flex-col gap-4'>
        <fieldset className='border-0 p-0'>
          <legend className='sr-only'>Notification rule type</legend>
          {(['on-change', 'time-of-day'] as const).map((value) => (
            <label
              className='ga-radio-row'
              data-cy={
                value === 'on-change' ? 'notify-on-change' : 'notify-at-time'
              }
              key={value}
            >
              <input
                type='radio'
                className='mt-1 h-4 w-4 shrink-0 border-line-strong'
                name='ruleType'
                value={value}
                checked={ruleType === value}
                disabled={props.disabled}
                onChange={handleRuleChange}
              />
              {value === 'on-change' ? (
                <span>
                  Notify when on-call changes{' '}
                  <Tooltip title='When multiple rules are configured, including timed notifications, only a single message will be sent to each destination when a change occurs.'>
                    <Info />
                  </Tooltip>
                </span>
              ) : (
                <span>Notify at a specific day and time every week</span>
              )}
            </label>
          ))}
        </fieldset>

        {props.value.time && (
          <p className='text-sm text-ink-soft italic'>
            Times shown in schedule timezone ({zone})
          </p>
        )}

        <div className='grid grid-cols-1 items-center gap-4 sm:grid-cols-12'>
          <div className='sm:col-span-5 md:col-span-4'>
            <FormField
              component={ISOTimePicker}
              timeZone={zone}
              fullWidth
              name='time'
              disabled={!props.value.time}
              required={!!props.value.time}
              hint={
                <Time
                  format='clock'
                  time={props.value.time}
                  suffix=' in local time'
                />
              }
            />
          </div>
          <div className='flex flex-wrap justify-between gap-1 sm:col-span-7 md:col-span-8'>
            {days.map((day, i) => (
              <div className='flex flex-col' key={i}>
                <span className='text-xs font-medium text-ink-soft'>{day}</span>
                <FormField
                  noError
                  component={Checkbox}
                  checkbox
                  name={`weekdayFilter[${i}]`}
                  disabled={!props.value.time}
                />
              </div>
            ))}
          </div>
        </div>

        <div className='mb-4 md:w-1/2'>
          <TextField
            fullWidth
            name='dest.type'
            label='Destination Type'
            disabled={props.disabled}
            select
            value={props.value.dest.type}
            onChange={(v: string) =>
              props.onChange({
                ...props.value,
                dest: { type: v, args: {} },
              })
            }
            error={!!props.destTypeError}
            helperText={props.destTypeError}
          >
            {destinationTypes.map((t) =>
              renderMenuItem({
                label: t.name,
                value: t.type,
                disabled: !t.enabled,
                disabledMessage: t.enabled ? '' : 'Disabled by administrator.',
              }),
            )}
          </TextField>
        </div>

        <DestinationField
          disabled={props.disabled}
          destType={props.value.dest.type}
          fieldErrors={props.destFieldErrors}
          value={props.value.dest.args || {}}
          onChange={(newValue) =>
            props.onChange({
              ...props.value,
              dest: { ...props.value.dest, args: newValue },
            })
          }
        />

        <Typography variant='caption'>{currentType?.userDisclaimer}</Typography>
      </div>
    </FormContainer>
  )
}
