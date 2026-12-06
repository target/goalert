import React from 'react'
import { Button, IconButton, Typography } from '../../ui'
import { DateTime } from 'luxon'
import { getEndOfWeek, getStartOfWeek } from '../luxon-helpers'
import { useCalendarNavigation } from './hooks'
import { ChevronLeft, ChevronRight } from '../../icons'

type ViewType = 'month' | 'week'
interface ScheduleCalendarToolbarProps {
  filter?: React.ReactNode
  endAdornment?: React.ReactNode
}

/*
 * The month/week toggle and navigation controls above the schedule calendar.
 *
 * The whole row wraps at 375px: the date controls stay on the first line and
 * the filter + view toggle + "Override" actions drop to a second, right-aligned
 * line. `md:` puts them back on one line.
 */
function ScheduleCalendarToolbar(
  props: ScheduleCalendarToolbarProps,
): JSX.Element {
  const { weekly, start, setParams: setNavParams } = useCalendarNavigation()

  const getHeader = (): string => {
    if (weekly) {
      const begin = getStartOfWeek(DateTime.fromISO(start))
      const end = getEndOfWeek(DateTime.fromISO(start))

      if (begin.month === end.month) {
        return `${end.monthLong} ${end.year}`
      }
      if (begin.year === end.year) {
        return `${begin.monthShort} — ${end.monthShort} ${end.year}`
      }

      return `${begin.monthShort} ${begin.year} — ${end.monthShort} ${end.year}`
    }

    return DateTime.fromISO(start).toFormat('LLLL yyyy')
  }

  /*
   * Resets the start date to the beginning of the month
   * when switching views.
   *
   * e.g. Monthly: February -> Weekly: Start at the week
   * of February 1st
   *
   * e.g. Weekly: February 17-23 -> Monthly: Start at the
   * beginning of February
   *
   * If viewing the current month however, show the current
   * week.
   */
  const onView = (nextView: ViewType): void => {
    const prevStartMonth = DateTime.fromISO(start).month
    const currMonth = DateTime.now().month

    // if viewing the current month, show the current week
    if (nextView === 'week' && prevStartMonth === currMonth) {
      setNavParams({ weekly: true, start: getStartOfWeek().toISODate() })

      // if not on the current month, show the first week of the month
    } else if (nextView === 'week' && prevStartMonth !== currMonth) {
      setNavParams({
        weekly: true,
        start: DateTime.fromISO(start).startOf('month').toISODate(),
      })

      // go from week to monthly view
      // e.g. if navigating to an overlap of two months such as
      // Jan 27 - Feb 2, show the latter month (February)
    } else {
      setNavParams({
        weekly: false,
        start: getEndOfWeek(DateTime.fromISO(start))
          .startOf('month')
          .toISODate(),
      })
    }
  }

  const onNavigate = (next: DateTime): void => {
    if (weekly) {
      setNavParams({ start: getStartOfWeek(next).toISODate() })
    } else {
      setNavParams({ start: next.startOf('month').toISODate() })
    }
  }

  const handleTodayClick = (): void => {
    onNavigate(DateTime.now())
  }

  const handleNextClick = (): void => {
    const timeUnit = weekly ? { weeks: 1 } : { months: 1 }
    const next = DateTime.fromISO(start).plus(timeUnit)
    onNavigate(next)
  }

  const handleBackClick = (): void => {
    const timeUnit = weekly ? { weeks: 1 } : { months: 1 }
    const next = DateTime.fromISO(start).minus(timeUnit)
    onNavigate(next)
  }

  return (
    <div className='flex flex-col items-start gap-3 pb-4 md:flex-row md:items-center md:justify-between'>
      <div className='flex items-center gap-1'>
        <Button
          data-cy='show-today'
          onClick={handleTodayClick}
          title={DateTime.local().toFormat('cccc, LLLL d')}
          variant='outlined'
        >
          Today
        </Button>

        <IconButton
          data-cy='back'
          onClick={handleBackClick}
          title={`Previous ${weekly ? 'week' : 'month'}`}
        >
          <ChevronLeft aria-hidden />
        </IconButton>
        <IconButton
          data-cy='next'
          onClick={handleNextClick}
          title={`Next ${weekly ? 'week' : 'month'}`}
        >
          <ChevronRight aria-hidden />
        </IconButton>

        <Typography
          className='ml-2 text-lg font-semibold text-ink md:text-xl'
          component='h2'
          data-cy='calendar-header'
        >
          {getHeader()}
        </Typography>
      </div>

      <div className='flex w-full flex-wrap items-center justify-end gap-2 md:w-auto'>
        {props.filter}

        <div
          aria-label='Toggle between Monthly and Weekly views'
          className='inline-flex overflow-hidden rounded-lg border border-line-strong'
          role='group'
        >
          <Button
            className='min-h-11 flex-1 rounded-none border-0'
            data-cy='show-month'
            disabled={!weekly}
            onClick={(): void => onView('month')}
            title='Month view'
            variant={weekly ? 'outlined' : 'contained'}
          >
            Month
          </Button>
          <Button
            className='min-h-11 flex-1 rounded-none border-0'
            data-cy='show-week'
            disabled={weekly}
            onClick={(): void => onView('week')}
            title='Week view'
            variant={weekly ? 'contained' : 'outlined'}
          >
            Week
          </Button>
        </div>

        {props.endAdornment}
      </div>
    </div>
  )
}

export default ScheduleCalendarToolbar
