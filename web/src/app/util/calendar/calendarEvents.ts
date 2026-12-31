import type React from 'react'
import { DateTime, Interval } from 'luxon'
import _ from 'lodash'
import { parseInterval, trimSpans } from '../shifts'
import type { TemporarySchedule, UserOverride } from '../../../schema'
import type {
  OnCallShiftEvent,
  OverrideEvent,
  TempSchedEvent,
  TempSchedShiftEvent,
  ScheduleCalendarEvent,
  Shift,
} from './Calendar'

// Each event in the calendar carries segment bounds (segStart/segEnd) used by
// startAccessor/endAccessor so the event wrapper still shows the original times.
export type CalendarEventSegment = ScheduleCalendarEvent & {
  segStart: Date
  segEnd: Date
  _original: ScheduleCalendarEvent
}

export type EventAccessor = (event: CalendarEventSegment) => Date

export interface CalendarEventsResult {
  events: CalendarEventSegment[]
  startAccessor: EventAccessor
  endAccessor: EventAccessor
}

export interface BuildCalendarEventsOpts {
  shifts?: Shift[]
  temporarySchedules?: TemporarySchedule[]
  overrides?: UserOverride[]
  weekly: boolean
  userFilter?: string[]
  activeOnly?: boolean
  overrideTitleFn?: (o: UserOverride) => React.ReactNode
}

const DAY_MS = 24 * 60 * 60 * 1000

function wrapAsSegment(event: ScheduleCalendarEvent): CalendarEventSegment {
  return {
    ...event,
    segStart: event.start,
    segEnd: event.end,
    _original: event,
  } as CalendarEventSegment
}

function makeSegment(
  event: ScheduleCalendarEvent,
  segStart: Date,
  segEnd: Date,
): CalendarEventSegment {
  return {
    ...event,
    segStart,
    segEnd,
    _original: event,
  } as CalendarEventSegment
}

function isLocalMidnight(value: DateTime): boolean {
  return value.toMillis() === value.startOf('day').toMillis()
}

// A date-only event is bounded by local midnights. Its elapsed duration is not
// relevant: a local calendar day can be 23 or 25 hours across a DST change.
function isDateOnly(start: DateTime, end: DateTime): boolean {
  return isLocalMidnight(start) && isLocalMidnight(end)
}

// Split a midnight-crossing onCallShift into per-day segments so that
// react-big-calendar's TimeGrid isSameDate check routes them to the time grid
// rather than the all-day row. Each segment keeps the original start/end for
// display while segStart/segEnd carry the clamped rendering bounds.
//
// Only weekly onCallShift events are eligible. allDay events, date-only events,
// events of one local day or more, and non-midnight-crossing events stay as a
// single segment.
//
// Rule 9: when the original end is exactly local midnight, the final segment is
// capped at midnight - 1 ms and no next-day segment is created.
function splitIntoSegments(
  event: ScheduleCalendarEvent,
  weekly: boolean,
): CalendarEventSegment[] {
  if (!weekly || event.type !== 'onCallShift') {
    return [wrapAsSegment(event)]
  }

  if ((event as ScheduleCalendarEvent & { allDay?: boolean }).allDay === true) {
    return [wrapAsSegment(event)]
  }

  const { start, end } = event
  const startDT = DateTime.fromJSDate(start)
  const endDT = DateTime.fromJSDate(end)

  // Exclude date-only events before doing any elapsed-duration check. A local
  // midnight-to-midnight day may be 23h (spring forward) or 25h (fall back).
  if (isDateOnly(startDT, endDT)) {
    return [wrapAsSegment(event)]
  }

  // Same local calendar date: no midnight crossing.
  if (startDT.startOf('day').toMillis() === endDT.startOf('day').toMillis()) {
    return [wrapAsSegment(event)]
  }

  const durationMs = end.getTime() - start.getTime()

  // Shifts of 24 hours or more keep the frozen-base all-day display.
  if (durationMs >= DAY_MS) {
    return [wrapAsSegment(event)]
  }

  // A timed shift must also be shorter than one local calendar day. Luxon's
  // calendar arithmetic keeps the same wall-clock time on the next day across
  // DST transitions, so this is not always 24 elapsed hours.
  if (endDT.toMillis() >= startDT.plus({ days: 1 }).toMillis()) {
    return [wrapAsSegment(event)]
  }

  const segments: CalendarEventSegment[] = []
  let segStart = start
  let segStartDT = startDT

  for (;;) {
    const nextMidnightDT = segStartDT.startOf('day').plus({ days: 1 })
    const nextMidnightMs = nextMidnightDT.toMillis()

    if (end.getTime() <= nextMidnightMs) {
      // If the event ends exactly at local midnight, do not create a zero-length
      // segment on the following day.
      const segEnd = isLocalMidnight(endDT) ? new Date(end.getTime() - 1) : end
      segments.push(makeSegment(event, segStart, segEnd))
      break
    }

    // Intermediate segment: run through local midnight - 1 ms.
    segments.push(makeSegment(event, segStart, new Date(nextMidnightMs - 1)))
    segStart = new Date(nextMidnightMs)
    segStartDT = nextMidnightDT
  }

  return segments
}

export function buildCalendarEvents(
  opts: BuildCalendarEventsOpts,
): CalendarEventsResult {
  const {
    shifts = [],
    temporarySchedules = [],
    overrides = [],
    userFilter = [],
    activeOnly = false,
    overrideTitleFn,
  } = opts

  const getOverrideTitle = overrideTitleFn ?? ((): string => 'Override')

  const tempSchedules: TempSchedEvent[] = temporarySchedules.map((sched) => ({
    type: 'tempSched' as const,
    start: new Date(sched.start),
    end: new Date(sched.end),
    title: 'Temporary Schedule',
    tempSched: sched,
  }))

  const overrideEvents: OverrideEvent[] = overrides.map((o) => ({
    type: 'override' as const,
    start: new Date(o.start),
    end: new Date(o.end),
    title: getOverrideTitle(o),
    override: o,
  }))

  const tempSchedShifts: TempSchedShiftEvent[] = _.flatten(
    temporarySchedules.map((sched) =>
      sched.shifts.map((s) => ({
        ...s,
        type: 'tempSchedShift' as const,
        start: new Date(s.start),
        end: new Date(s.end),
        title: s.user?.name ?? '',
        tempSched: sched,
        user: s.user ?? undefined,
      })),
    ),
  )

  const fixedIntervals = tempSchedules.map((t) =>
    parseInterval(
      { start: t.start.toISOString(), end: t.end.toISOString() },
      'local',
    ),
  )

  const onCallShiftEvents: OnCallShiftEvent[] = trimSpans(
    shifts,
    fixedIntervals,
    'local',
  ).map((s) => ({
    ...s,
    start: new Date(s.start),
    end: new Date(s.end),
    type: 'onCallShift' as const,
    title: s.user?.name ?? s.targetName ?? '',
    user: s.user ?? undefined,
  }))

  let allEvents: ScheduleCalendarEvent[] = [
    ...tempSchedules,
    ...tempSchedShifts,
    ...overrideEvents,
    ...onCallShiftEvents,
  ]

  if (userFilter.length > 0) {
    allEvents = allEvents.filter((shift) =>
      shift?.user?.id ? userFilter.includes(shift.user.id) : false,
    )
  }

  if (activeOnly) {
    allEvents = allEvents.filter(
      (shift) =>
        shift.type === 'tempSched' ||
        shift.type === 'tempSchedShift' ||
        Interval.fromDateTimes(shift.start, shift.end).contains(
          DateTime.local(),
        ),
    )
  }

  const { weekly } = opts
  const events: CalendarEventSegment[] = allEvents.flatMap((e) =>
    splitIntoSegments(e, weekly),
  )

  const startAccessor: EventAccessor = (e) => e.segStart
  const endAccessor: EventAccessor = (e) => e.segEnd

  return { events, startAccessor, endAccessor }
}
