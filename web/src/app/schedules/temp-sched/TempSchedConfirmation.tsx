import React, { ReactNode } from 'react'
import { TempSchedValue } from './sharedUtils'
import { Typography } from '../../ui'
import { gql, useQuery } from 'urql'
import TempSchedShiftsList from './TempSchedShiftsList'

const query = gql`
  query schedShifts($id: ID!, $start: ISOTimestamp!, $end: ISOTimestamp!) {
    schedule(id: $id) {
      id
      shifts(start: $start, end: $end) {
        userID
        user {
          id
          name
        }
        start
        end
        truncated
      }
    }
  }
`

interface TempSchedConfirmationProps {
  scheduleID: string
  value: TempSchedValue
}

export default function TempSchedConfirmation({
  scheduleID,
  value,
}: TempSchedConfirmationProps): ReactNode {
  const [{ data, fetching }] = useQuery({
    query,
    variables: {
      id: scheduleID,
      start: value.start,
      end: value.end,
    },
  })

  if (fetching) return 'Loading...'

  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
      <div className='min-w-0'>
        <Typography component='h3' className='text-[1.15rem]'>
          Current Temporary Schedule
        </Typography>
        <TempSchedShiftsList
          confirmationStep
          scheduleID={scheduleID}
          value={data.schedule.shifts}
          start={value.start}
          end={value.end}
          edit={false}
          compareRemovals={value.shifts}
        />
      </div>
      <div className='min-w-0'>
        <Typography component='h3' className='text-[1.15rem]'>
          Proposed Changes
        </Typography>
        <TempSchedShiftsList
          confirmationStep
          scheduleID={scheduleID}
          value={value.shifts}
          start={value.start}
          end={value.end}
          edit={false}
          compareAdditions={data.schedule.shifts}
        />
      </div>
    </div>
  )
}
