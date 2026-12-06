import React, { ReactElement, useContext } from 'react'
import { Button, Card, Switch, Typography } from '../../ui'
import { Calendar as RBCalendar } from 'react-big-calendar'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import ScheduleCalendarToolbar from './CalendarToolbar'
import { useResetURLParams, useURLParam } from '../../actions'
import { DateTime, Interval } from 'luxon'
import LuxonLocalizer from '../LuxonLocalizer'
import { parseInterval, trimSpans } from '../shifts'
import _ from 'lodash'
import { AccountSwitch, AccountMinus, AccountPlus, GroupAdd } from '../../icons'
import FilterContainer from '../FilterContainer'
import { UserSelect } from '../../selection'
import { useCalendarNavigation } from './hooks'
import { OverrideDialogContext } from '../../schedules/ScheduleDetails'
import {
  OnCallShift,
  TemporarySchedule,
  User,
  UserOverride,
} from '../../../schema'
import CalendarEventWrapper from './CalendarEventWrapper'

const localizer = LuxonLocalizer(DateTime, { firstDayOfWeek: 0 })

/*
 * react-big-calendar only ever reads `eventPropGetter()`'s `style`, so the
 * event colours have to stay inline; the rest of the grid (borders, fonts,
 * the weekly "now" line, off-range days) is re-skinned by the `ga-calendar*`
 * classes in `styles/tailwind.css`.
 *
 * MUI's `primary.main`/`secondary.main` pair is gone, so temporary schedules
 * and overrides use a muted surface token rather than a second brand colour.
 */
const EVENT_STYLE_ON_CALL: React.CSSProperties = {
  backgroundColor: 'var(--color-brand)',
  color: 'var(--color-brand-ink)',
}

const EVENT_STYLE_MUTED: React.CSSProperties = {
  backgroundColor: 'var(--color-surface-2)',
  color: 'var(--color-ink)',
  boxShadow: 'inset 0 0 0 1px var(--color-line-strong)',
}

interface CalendarEvent {
  title: React.ReactNode
  start: Date
  end: Date
  user?: {
    name: string
    id: string
  }
  targetName?: string
  targetID?: string
}

export interface OnCallShiftEvent extends CalendarEvent {
  type: 'onCallShift'
  userID: string
  user?: User
  truncated: boolean
}

export interface OverrideEvent extends CalendarEvent {
  type: 'override'
  override: UserOverride
}

export interface TempSchedEvent extends CalendarEvent {
  type: 'tempSched'
  tempSched: TemporarySchedule
}

export interface TempSchedShiftEvent extends CalendarEvent {
  type: 'tempSchedShift'
  tempSched: TemporarySchedule
}

export type ScheduleCalendarEvent =
  | OnCallShiftEvent
  | OverrideEvent
  | TempSchedEvent
  | TempSchedShiftEvent

export interface Shift extends OnCallShift {
  targetName?: string
  targetID?: string
}

interface CalendarProps {
  scheduleID?: string
  shifts: Shift[]
  overrides?: UserOverride[]
  temporarySchedules?: TemporarySchedule[]
  loading: boolean
  showScheduleLink?: boolean
}

interface CalendarEventWrapperProps extends CalendarProps {
  event: ScheduleCalendarEvent
  children: ReactElement
}

function CalendarEventWrapperWithLink(
  props: CalendarEventWrapperProps,
): JSX.Element {
  return (
    <CalendarEventWrapper {...props} event={props.event} showScheduleLink>
      {props.children}
    </CalendarEventWrapper>
  )
}

export default function Calendar(props: CalendarProps): JSX.Element {
  const { scheduleID, shifts, temporarySchedules, showScheduleLink } = props
  const { weekly, start } = useCalendarNavigation()
  const { setOverrideDialog } = useContext(OverrideDialogContext)

  const [activeOnly, setActiveOnly] = useURLParam<boolean>('activeOnly', false)
  const [userFilter, setUserFilter] = useURLParam<string[]>('userFilter', [])
  const resetFilter = useResetURLParams('userFilter', 'activeOnly')

  function eventStyleGetter(
    event: ScheduleCalendarEvent,
  ): React.HTMLAttributes<HTMLDivElement> {
    if (event.type === 'tempSched' || event.type === 'override') {
      return { style: EVENT_STYLE_MUTED }
    }

    return { style: EVENT_STYLE_ON_CALL }
  }

  function dayStyleGetter(date: Date): React.HTMLAttributes<HTMLDivElement> {
    const outOfBounds =
      DateTime.fromISO(start).month !== DateTime.fromJSDate(date).month
    const currentDay = DateTime.local().hasSame(
      DateTime.fromJSDate(date),
      'day',
    )

    if (outOfBounds || currentDay) {
      // Today's cell and the neighbouring months' days get a subtle tint; the
      // cell borders themselves come from the `ga-calendar` stylesheet.
      return { style: { backgroundColor: 'var(--color-surface-2)' } }
    }

    return {}
  }

  const getOverrideTitle = (o: UserOverride): JSX.Element => {
    if (o.addUser && o.removeUser) {
      // replace override
      return (
        <div>
          <AccountSwitch
            className='ga-override-icon'
            title='Replace Override'
          />
          Override
        </div>
      )
    }
    if (o.addUser) {
      // add override
      return (
        <div>
          <AccountPlus className='ga-override-icon' title='Add Override' />
          Override
        </div>
      )
    }
    // remove override
    return (
      <div>
        <AccountMinus className='ga-override-icon' title='Remove Override' />
        Override
      </div>
    )
  }

  const getCalEvents = (
    shifts: Shift[] = [],
    _tempScheds: TemporarySchedule[] = [],
    userOverrides: UserOverride[] = [],
  ): ScheduleCalendarEvent[] => {
    const tempSchedules: TempSchedEvent[] = _tempScheds.map((sched) => ({
      type: 'tempSched',
      start: new Date(sched.start),
      end: new Date(sched.end),
      title: 'Temporary Schedule',
      tempSched: sched,
    }))

    const overrides: OverrideEvent[] = userOverrides.map((o) => ({
      type: 'override',
      start: new Date(o.start),
      end: new Date(o.end),
      title: getOverrideTitle(o),
      override: o,
    }))

    const tempSchedShifts: TempSchedShiftEvent[] = _.flatten(
      _tempScheds.map((sched) => {
        return sched.shifts.map((s) => ({
          ...s,
          type: 'tempSchedShift',
          start: new Date(s.start),
          end: new Date(s.end),
          title: s.user?.name ?? '',
          tempSched: sched,
          user: s.user ?? undefined,
        }))
      }),
    )

    const fixedIntervals = tempSchedules.map((t) =>
      parseInterval(
        { start: t.start.toISOString(), end: t.end.toISOString() },
        'local',
      ),
    )

    // Remove shifts within a temporary schedule, and trim any that overlap
    const onCallShiftEvents: OnCallShiftEvent[] = trimSpans(
      shifts,
      fixedIntervals,
      'local',
    ).map((s) => ({
      ...s,
      start: new Date(s.start),
      end: new Date(s.end),
      type: 'onCallShift',
      title: s.user?.name ?? s.targetName ?? '',
      user: s.user ?? undefined,
    }))

    let filteredShifts: ScheduleCalendarEvent[] = [
      ...tempSchedules,
      ...tempSchedShifts,
      ...overrides,
      ...onCallShiftEvents,
    ]

    // if any users in users array, only show the ids present
    if (userFilter.length > 0) {
      filteredShifts = filteredShifts.filter((shift) =>
        shift?.user?.id ? userFilter.includes(shift.user.id) : false,
      )
    }

    if (activeOnly) {
      filteredShifts = filteredShifts.filter(
        (shift) =>
          shift.type === 'tempSched' ||
          shift.type === 'tempSchedShift' ||
          Interval.fromDateTimes(shift.start, shift.end).contains(
            DateTime.local(),
          ),
      )
    }

    return filteredShifts
  }

  return (
    <React.Fragment>
      <Typography variant='caption' color='textSecondary'>
        <i>
          Times shown are in {Intl.DateTimeFormat().resolvedOptions().timeZone}
        </i>
      </Typography>
      <Card className='p-4' data-cy='calendar'>
        <ScheduleCalendarToolbar
          filter={
            <FilterContainer
              onReset={resetFilter}
              iconButtonProps={{
                size: 'small',
                className: 'mr-3.5',
              }}
            >
              <Switch
                checked={activeOnly}
                label='Active shifts only'
                onChange={(e) => setActiveOnly(e.target.checked)}
              />
              {scheduleID && (
                <UserSelect
                  label='Filter users...'
                  multiple
                  value={userFilter}
                  onChange={setUserFilter}
                />
              )}
            </FilterContainer>
          }
          endAdornment={
            scheduleID && (
              <Button
                className='ml-3.5'
                data-cy='new-override'
                onClick={(): void =>
                  setOverrideDialog({
                    variantOptions: ['replace', 'remove', 'add', 'temp'],
                    removeUserReadOnly: false,
                  })
                }
                startIcon={<GroupAdd />}
                title='Make temporary change to schedule'
                variant='contained'
              >
                Override
              </Button>
            )
          }
        />
        {/*
         * The 7-column grid cannot shrink much further before it becomes
         * unreadable, so it scrolls inside its own container instead of
         * pushing the page into horizontal overflow. `relative` makes that
         * scroll box the containing block for the event tooltip.
         */}
        <div className='ga-calendar-scroll relative'>
          <div className='ga-calendar-grid'>
            <RBCalendar
              date={DateTime.fromISO(start).toJSDate()}
              localizer={localizer}
              events={getCalEvents(shifts, temporarySchedules, props.overrides)}
              className='ga-calendar h-[45rem]'
              tooltipAccessor={() => ''}
              views={['month', 'week']}
              view={weekly ? 'week' : 'month'}
              showAllEvents
              eventPropGetter={eventStyleGetter}
              dayPropGetter={dayStyleGetter}
              onNavigate={(): void => {}} // stub to hide false console err
              onView={(): void => {}} // stub to hide false console err
              components={{
                // @ts-expect-error Property 'children' does not exist on type - yes it does
                eventWrapper: showScheduleLink
                  ? CalendarEventWrapperWithLink
                  : CalendarEventWrapper,
                toolbar: () => null,
              }}
            />
          </div>
        </div>
      </Card>
    </React.Fragment>
  )
}
