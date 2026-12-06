import React from 'react'
import { Button, Card } from '../../ui'
import { Replay } from '../../icons'
import { ISODateTimePicker } from '../../util/ISOPickers'
import Search from '../../util/Search'
import { useMessageLogsParams } from './util'

export default function AdminMessageLogsControls(): React.JSX.Element {
  const [params, setParams] = useMessageLogsParams()

  return (
    <Card>
      <div className='flex flex-wrap items-end gap-2 p-2'>
        <div className='min-w-56 flex-1'>
          <Search transition={false} fullWidth />
        </div>
        <div className='min-w-0'>
          <ISODateTimePicker
            placeholder='Start'
            name='startDate'
            value={params.start}
            onChange={(newStart: string): void => {
              setParams({ ...params, start: newStart as string })
            }}
            label='Created After'
            size='small'
            variant='outlined'
          />
        </div>
        <div className='min-w-0'>
          <ISODateTimePicker
            placeholder='End'
            name='endDate'
            value={params.end}
            label='Created Before'
            onChange={(newEnd: string): void => {
              setParams({ ...params, end: newEnd as string })
            }}
            size='small'
            variant='outlined'
          />
        </div>
        <div>
          <Button
            aria-label='Reset Filters'
            variant='outlined'
            onClick={() => {
              setParams({
                search: '',
                start: '',
                end: '',
              })
            }}
            endIcon={<Replay />}
            className='h-full'
          >
            Reset
          </Button>
        </div>
      </div>
    </Card>
  )
}
