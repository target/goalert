import React from 'react'
import { DateTime } from 'luxon'
import { gql, useQuery } from 'urql'
import { RotationType, ISODuration, CreateRotationInput } from '../../schema'
import { Time } from '../util/Time'
import { Grid, Typography } from '../ui'

const query = gql`
  query calcRotationHandoffTimes($input: CalcRotationHandoffTimesInput) {
    calcRotationHandoffTimes(input: $input)
  }
`

// getShiftDuration converts a count and one of ['hourly', 'daily', 'weekly', 'monthly']
// into the shift length to ISODuration.
function getShiftDuration(count: number, type: RotationType): ISODuration {
  switch (type) {
    case 'monthly':
      return `P${count}M`
    case 'weekly':
      return `P${count}W`
    case 'daily':
      return `P${count}D`
    case 'hourly':
      return `PT${count}H`
    default:
      throw new Error('unknown rotation type: ' + type)
  }
}

interface RotationFormHandoffTimesProps {
  value: CreateRotationInput
}

export default function RotationFormHandoffTimes({
  value,
}: RotationFormHandoffTimesProps): React.JSX.Element {
  const [{ data, fetching, error }] = useQuery({
    query,
    variables: {
      input: {
        handoff: value.start,
        timeZone: value.timeZone,
        shiftLength: getShiftDuration(value.shiftLength as number, value.type),
        count: 3,
      },
    },
  })
  const isCalculating = !data || fetching

  const isHandoffValid = DateTime.fromISO(value.start).isValid
  const nextHandoffs = isCalculating ? [] : data.calcRotationHandoffTimes

  return (
    <Grid item xs={12} className='h-28'>
      <Typography variant='body2' className='font-bold'>
        Upcoming Handoff times:
      </Typography>
      {isHandoffValid ? (
        <ol className='m-0 list-none p-0'>
          {nextHandoffs.map((time: string, i: number) => (
            <Typography key={i} component='li' variant='body2'>
              <Time time={time} zone={value.timeZone} />
            </Typography>
          ))}
        </ol>
      ) : (
        <Typography variant='body2' color='textSecondary'>
          Please enter a valid handoff time.
        </Typography>
      )}

      {error && isHandoffValid && (
        <Typography variant='body2' color='error'>
          {error.message}
        </Typography>
      )}
    </Grid>
  )
}
