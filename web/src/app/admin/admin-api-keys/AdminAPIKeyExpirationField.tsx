import React, { useEffect, useState } from 'react'
import { MenuItem, Select, Typography } from '../../ui'
import { ISODateTimePicker } from '../../util/ISOPickers'
import { DateTime } from 'luxon'
import { Time } from '../../util/Time'
import { selectedDaysUntilTimestamp } from './util'

// props object for this compoenent
interface FieldProps {
  onChange: (val: string) => void
  value: string
  disabled: boolean
  label: string
}

const presets = [7, 15, 30, 60, 90]

export default function AdminAPIKeyExpirationField(
  props: FieldProps,
): React.JSX.Element {
  const [selected, setSelected] = useState<number>(
    selectedDaysUntilTimestamp(props.value, presets),
  )

  useEffect(() => {
    if (!selected) return // if custom is selected, do nothing

    // otherwise keep the selected preset in sync with expiration time
    setSelected(selectedDaysUntilTimestamp(props.value, presets))
  }, [props.value])

  if (props.disabled) {
    return (
      <ISODateTimePicker
        disabled
        value={props.value}
        label={props.label}
        onChange={props.onChange}
      />
    )
  }

  return (
    <div className='flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-start'>
      <div className='w-full min-w-0 sm:w-1/4'>
        <Select
          label={props.label}
          fullWidth
          value={selected}
          onChange={(val: string): void => {
            const num = +val
            setSelected(num)

            if (num === 0) return
            props.onChange(DateTime.utc().plus({ days: num }).toISO())
          }}
        >
          {presets.map((days) => (
            <MenuItem key={days} value={days}>
              {days} days
            </MenuItem>
          ))}
          <MenuItem value={0}>Custom...</MenuItem>
        </Select>
      </div>

      {selected ? ( // if a preset is selected, show the expiration time
        <div className='w-full min-w-0 pt-4'>
          <Typography
            gutterBottom
            variant='subtitle2'
            component='div'
            color='textSecondary'
          >
            The token will expire <Time time={props.value} />
          </Typography>
        </div>
      ) : (
        // if custom is selected, show date picker
        <div className='w-full min-w-0 sm:w-3/4'>
          <ISODateTimePicker
            value={props.value}
            onChange={props.onChange}
            fullWidth
          />
        </div>
      )}
    </div>
  )
}
