import React from 'react'
import { CardContent, CardHeader, MenuItem, Select, Typography } from '../../ui'
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from 'recharts'
import AutoSizer from 'react-virtualized-auto-sizer'
import _ from 'lodash'
import { DateTime, Duration } from 'luxon'
import Spinner from '../../loading/components/Spinner'
import { gql, useQuery } from 'urql'
import { Time } from '../../util/Time'
import { getValidIntervals, useMessageLogsParams } from './util'

type Stats = Array<{
  start: string
  end: string
  count: number
}>

interface MessageLogGraphData {
  date: string
  label: React.JSX.Element
  count: number
}

const statsQuery = gql`
  query messageStatsQuery(
    $logsInput: MessageLogSearchOptions
    $statsInput: TimeSeriesOptions!
  ) {
    messageLogs(input: $logsInput) {
      stats {
        timeSeries(input: $statsInput) {
          start
          end
          count
        }
      }
    }
  }
`

/*
 * The chart is drawn by recharts, which takes colors as values rather than
 * classes. These are the `--color-*` tokens from `styles/tailwind.css`, so the
 * chart follows light/dark mode the same way the rest of the app does.
 */
const AXIS_COLOR = 'var(--color-ink-soft)'
const LINE_COLOR = 'var(--color-brand)'
const TOOLTIP_CURSOR = 'var(--color-canvas)'

export default function AdminMessageLogsGraph(): React.JSX.Element {
  const [{ search, start, end, graphInterval }, setParams] =
    useMessageLogsParams()

  const [{ data, fetching, error }] = useQuery({
    query: statsQuery,
    variables: {
      logsInput: {
        search,
        createdAfter: start,
        createdBefore: end,
      },
      statsInput: {
        bucketDuration: graphInterval,
        bucketOrigin: start,
      },
    },
  })
  const stats: Stats = data?.messageLogs?.stats?.timeSeries ?? []

  const graphData = React.useMemo(
    (): MessageLogGraphData[] =>
      stats.map(({ start, end, count }) => ({
        count,
        date: start,
        label: (
          <React.Fragment>
            <Time time={start} /> - <Time time={end} />
          </React.Fragment>
        ),
      })),
    [stats],
  )

  const formatIntervals = (label: string): string => {
    if (label.toString() === '0' || label === 'auto') return ''
    const dt = DateTime.fromISO(label)
    const dur = Duration.fromISO(graphInterval)

    if (dur.as('hours') < 1)
      return dt.toLocaleString({
        hour: 'numeric',
        minute: 'numeric',
      })

    if (dur.as('days') < 1) return dt.toLocaleString({ hour: 'numeric' })

    return dt.toLocaleString({
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className='w-full min-w-0'>
      <div className='ga-card'>
        <CardHeader
          title='Message Logs'
          subheader={
            (fetching && <Spinner text='Loading...' />) ||
            (error && (
              <Typography>Error loading graph: {error.message}</Typography>
            ))
          }
        />
        <CardContent className='font-sans'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select
              label='Interval Duration'
              name='interval-select'
              fullWidth={false}
              className='min-w-40'
              value={graphInterval}
              onChange={(value: string): void =>
                setParams({ graphInterval: value })
              }
            >
              {getValidIntervals({ start, end }).map((ivl) => (
                <MenuItem key={ivl.value} value={ivl.value}>
                  {ivl.label}
                </MenuItem>
              ))}
            </Select>
          </div>

          {/*
           * Fixed-height, horizontally-scrolling wrapper: `AutoSizer` needs a
           * definite width, and the container query scrolls inside itself at
           * 375px instead of pushing the page into overflow.
           */}
          <div
            data-cy='message-logs-graph'
            className='ga-calendar-scroll mt-2 h-[500px] w-full'
          >
            <AutoSizer>
              {({ width, height }: { width: number; height: number }) => (
                <LineChart
                  data={graphData}
                  width={width}
                  height={height}
                  margin={{
                    top: 30,
                    right: 50,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray='4'
                    vertical={false}
                    stroke={AXIS_COLOR}
                  />
                  <XAxis
                    dataKey='date'
                    type='category'
                    stroke={AXIS_COLOR}
                    tickFormatter={formatIntervals}
                    minTickGap={15}
                  />
                  <YAxis
                    type='number'
                    dataKey='count'
                    allowDecimals={false}
                    interval='preserveStart'
                    stroke={AXIS_COLOR}
                  />
                  <Tooltip
                    cursor={{ fill: TOOLTIP_CURSOR }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null

                      const p = payload[0].payload
                      return (
                        <div
                          data-cy='message-log-tooltip'
                          className='ga-card p-1'
                        >
                          <Typography variant='body2'>{p.label}</Typography>
                          <Typography variant='body2'>
                            Count: {p.count}
                          </Typography>
                        </div>
                      )
                    }}
                  />
                  <Legend />
                  <Line
                    type='monotone'
                    strokeWidth={2}
                    stroke={LINE_COLOR}
                    activeDot={{ r: 8 }}
                    isAnimationActive={false}
                    dot={(props) => <circle {..._.omit(props, 'dataKey')} />}
                    name='Message Counts'
                    dataKey='count'
                  />
                </LineChart>
              )}
            </AutoSizer>
          </div>
        </CardContent>
      </div>
    </div>
  )
}
