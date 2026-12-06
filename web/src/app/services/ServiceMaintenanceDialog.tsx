import React, { useState, useEffect } from 'react'
import { gql, useMutation } from 'urql'
import FormDialog from '../dialogs/FormDialog'
import { nonFieldErrors } from '../util/errutil'
import { DateTime } from 'luxon'
import { Time } from '../util/Time'
import { ISODateTimePicker } from '../util/ISOPickers'
import { Typography } from '../ui'

interface Props {
  serviceID: string
  expiresAt?: string
  onClose: () => void
}

function label(hours: number): JSX.Element {
  return (
    <span>
      <Time duration={{ hours }} /> (
      <Time prefix='ends ' time={DateTime.local().plus({ hours }).toISO()} />)
    </span>
  )
}

const durationOptions = [1, 2, 4]

function ServiceMaintenanceForm(props: {
  value: DateTime
  onChange: (val: DateTime) => void
}): JSX.Element {
  const [selectedOption, setSelectedOption] = useState(1)

  function handleOption(value: number): void {
    setSelectedOption(value)
    if (value === -1) return
    props.onChange(DateTime.local().plus({ hours: value }))
  }

  return (
    <div>
      <div
        className='flex flex-col gap-1'
        role='radiogroup'
        aria-label='Maintenance duration'
      >
        {durationOptions.map((hours) => (
          <label
            key={hours}
            className='flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink'
          >
            <input
              type='radio'
              name='maintenance-duration'
              className='h-4 w-4 accent-brand'
              checked={selectedOption === hours}
              onChange={() => handleOption(hours)}
            />
            {label(hours)}
          </label>
        ))}
        <label className='flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink'>
          <input
            type='radio'
            name='maintenance-duration'
            className='h-4 w-4 accent-brand'
            checked={selectedOption === -1}
            onChange={() => handleOption(-1)}
          />
          Until...
        </label>
      </div>
      <div className='mt-2 ml-4'>
        <ISODateTimePicker
          label='Select a date'
          helperText='Within 24 hours'
          value={props.value.toISO()}
          disabled={selectedOption !== -1}
          onChange={(iso) => props.onChange(DateTime.fromISO(iso))}
          min={DateTime.local().plus({ hours: 1 }).toISO()}
          max={DateTime.local().plus({ hours: 24 }).toISO()}
        />
      </div>
    </div>
  )
}

const mutation = gql`
  mutation updateService($input: UpdateServiceInput!) {
    updateService(input: $input)
  }
`

export default function ServiceMaintenanceModeDialog(
  props: Props,
): JSX.Element {
  const [endTime, setEndTime] = useState(DateTime.local().plus({ hours: 1 }))
  const [updateServiceStatus, updateService] = useMutation(mutation)

  useEffect(() => {
    if (!updateServiceStatus.data) return
    props.onClose()
  }, [updateServiceStatus.data])

  return (
    <FormDialog
      maxWidth='sm'
      title='Set Maintenance Mode'
      subTitle={
        <Typography>
          Pause all outgoing notifications and escalations for{' '}
          <Time
            duration={{
              hours: Math.ceil(endTime.diffNow('hours').hours),
            }}
          />
          . Incoming alerts will still be created and will continue as normal
          after maintenance mode ends.
        </Typography>
      }
      loading={updateServiceStatus.fetching}
      errors={nonFieldErrors(updateServiceStatus.error)}
      onClose={props.onClose}
      onSubmit={() =>
        updateService(
          {
            input: {
              id: props.serviceID,
              maintenanceExpiresAt: endTime.toISO(),
            },
          },
          {
            additionalTypenames: ['Service'],
          },
        )
      }
      form={
        <ServiceMaintenanceForm
          onChange={(value) => setEndTime(value)}
          value={endTime}
        />
      }
    />
  )
}
