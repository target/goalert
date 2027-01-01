import React from 'react'
import { Calendar as RBCalendar } from 'react-big-calendar'
import { renderToStaticMarkup } from 'react-dom/server'
import { DateTime, Settings } from 'luxon'
import LuxonLocalizer from '../LuxonLocalizer'
import { buildCalendarEvents } from './calendarEvents'
import type { CalendarEventsResult } from './calendarEvents'
import type { Shift } from './Calendar'
import type { TemporarySchedule, User, UserOverride } from '../../../schema'

const localizer = LuxonLocalizer(DateTime, { firstDayOfWeek: 0 })

// Week of 2024-01-07 (Sun). Mon=Jan 8, Tue=Jan 9, Wed=Jan 10, Thu=Jan 11.
const WEEK_DATE = new Date('2024-01-07T00:00:00Z')
const MONTH_DATE = new Date('2024-01-01T00:00:00Z')
const TOLERANCE = 0.1

// Keep the original tests anchored to UTC even when the test runner itself is
// started in another timezone. The timezone-specific tests override this
// temporarily via inTimeZone().
beforeAll(() => {
  process.env.TZ = 'UTC'
  Settings.resetCaches()
})

// ── Minimal fixture helpers ───────────────────────────────────────────────────

function mkShift(
  startISO: string,
  endISO: string,
  title: string,
  extras?: Partial<Shift>,
): Shift {
  return {
    start: startISO,
    end: endISO,
    truncated: false,
    userID: 'u1',
    targetName: title,
    ...extras,
  }
}

function mkOverride(startISO: string, endISO: string, id = 'o1'): UserOverride {
  return {
    id,
    start: startISO,
    end: endISO,
    addUserID: '',
    removeUserID: 'u1',
    target: { id: 'sched1', name: 'Schedule', type: 'schedule' },
  }
}

function mkTempSched(
  startISO: string,
  endISO: string,
  shiftTitle?: string,
): TemporarySchedule {
  const shifts = shiftTitle
    ? [
        {
          start: startISO,
          end: endISO,
          truncated: false,
          userID: 'u2',
          user: {
            id: 'u2',
            name: shiftTitle,
            email: '',
            role: 'user' as const,
          } as unknown as User,
        },
      ]
    : []
  return { start: startISO, end: endISO, shifts }
}

// ── Timezone helpers ──────────────────────────────────────────────────────────

// Bun honors changes to process.env.TZ. Luxon caches the local zone, so reset
// its caches after changing zones and restore everything afterwards.
function inTimeZone(tz: string, fn: () => void): void {
  const previous = process.env.TZ ?? 'UTC'
  process.env.TZ = tz
  Settings.resetCaches()
  try {
    fn()
  } finally {
    process.env.TZ = previous
    Settings.resetCaches()
  }
}

// Return local Sunday midnight for the week containing the given ISO instant.
function weekStartFor(iso: string): Date {
  const dt = DateTime.fromJSDate(new Date(iso))
  return dt
    .startOf('day')
    .minus({ days: dt.weekday % 7 })
    .toJSDate()
}

// ── Render helpers ────────────────────────────────────────────────────────────

function renderWeek(
  result: CalendarEventsResult,
  date: Date = WEEK_DATE,
): string {
  return renderToStaticMarkup(
    React.createElement(
      RBCalendar as unknown as React.ComponentType<Record<string, unknown>>,
      {
        date,
        localizer,
        events: result.events,
        views: ['week'],
        view: 'week',
        showAllEvents: true,
        tooltipAccessor: () => '',
        startAccessor: result.startAccessor,
        endAccessor: result.endAccessor,
        components: { toolbar: () => null },
      },
    ),
  )
}

function renderMonth(result: CalendarEventsResult): string {
  return renderToStaticMarkup(
    React.createElement(
      RBCalendar as unknown as React.ComponentType<Record<string, unknown>>,
      {
        date: MONTH_DATE,
        localizer,
        events: result.events,
        views: ['month'],
        view: 'month',
        showAllEvents: true,
        tooltipAccessor: () => '',
        startAccessor: result.startAccessor,
        endAccessor: result.endAccessor,
        components: { toolbar: () => null },
      },
    ),
  )
}

// ── Frozen-base month-view oracle ─────────────────────────────────────────────
// These events are constructed directly from the fixtures, not by
// buildCalendarEvents, and are never passed through the splitter. Their
// accessors are the original start/end, matching the frozen-base Calendar.tsx.

interface RawEvent {
  title: string
  start: Date
  end: Date
}

function rawEvent(title: string, startISO: string, endISO: string): RawEvent {
  return {
    title,
    start: new Date(startISO),
    end: new Date(endISO),
  }
}

function renderMonthRaw(events: RawEvent[]): string {
  return renderToStaticMarkup(
    React.createElement(
      RBCalendar as unknown as React.ComponentType<Record<string, unknown>>,
      {
        date: MONTH_DATE,
        localizer,
        events,
        views: ['month'],
        view: 'month',
        showAllEvents: true,
        tooltipAccessor: () => '',
        startAccessor: (e: RawEvent) => e.start,
        endAccessor: (e: RawEvent) => e.end,
        components: { toolbar: () => null },
      },
    ),
  )
}

// ── HTML oracle helpers ───────────────────────────────────────────────────────

/** Returns true if the event title appears in the all-day header (before rbc-time-content). */
function isInAllDayRow(html: string, title: string): boolean {
  const tcIdx = html.indexOf('rbc-time-content')
  const marker = `>${title}<`
  if (tcIdx === -1) return html.includes(marker)
  return html.slice(0, tcIdx).includes(marker)
}

/** Returns the {top, height} percentages of the event title in the given day column (0=Sun,1=Mon,2=Tue). */
function getEventPos(
  html: string,
  title: string,
  col: number,
): { top: number; height: number } | null {
  const tcIdx = html.indexOf('rbc-time-content')
  if (tcIdx === -1) return null
  const cols = html.slice(tcIdx).split('rbc-day-slot')
  if (cols.length <= col + 1) return null
  const colHtml = cols[col + 1]

  const marker = `>${title}<`
  const markerIdx = colHtml.indexOf(marker)
  if (markerIdx === -1) return null

  const before = colHtml.slice(0, markerIdx)

  // Search backward for the nearest style attribute containing both top:X% and height:Y%.
  // The event container div carries the position style.
  let pos = before.length
  while (pos > 0) {
    const si = before.lastIndexOf('style="', pos)
    if (si === -1) break
    const se = before.indexOf('"', si + 7)
    if (se === -1) break
    const style = before.slice(si + 7, se)
    const topM = style.match(/top:([\d.]+)%/)
    const hM = style.match(/height:([\d.]+)%/)
    if (topM && hM) {
      return { top: parseFloat(topM[1]), height: parseFloat(hM[1]) }
    }
    pos = si
  }
  return null
}

/** Counts how many times the event title appears as content in the given day column. */
function countInColumn(html: string, title: string, col: number): number {
  const tcIdx = html.indexOf('rbc-time-content')
  if (tcIdx === -1) return 0
  const cols = html.slice(tcIdx).split('rbc-day-slot')
  if (cols.length <= col + 1) return 0
  const colHtml = cols[col + 1]
  const marker = `>${title}<`
  let count = 0
  let start = 0
  while (true) {
    const idx = colHtml.indexOf(marker, start)
    if (idx === -1) break
    count++
    start = idx + marker.length
  }
  return count
}

function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= TOLERANCE
}

// ── Tests ─────────────────────────────────────────────────────────────────────

test('1: Mon 12:00–Tue 00:00 is in time grid, Monday col top≈50% height≈50%, no Tue segment', () => {
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T12:00:00Z', '2024-01-09T00:00:00Z', 'T1')],
    weekly: true,
  })
  const html = renderWeek(result)

  expect(isInAllDayRow(html, 'T1')).toBe(false)
  const pos = getEventPos(html, 'T1', 1) // col 1 = Monday
  expect(pos).not.toBeNull()
  expect(near(pos!.top, 50)).toBe(true)
  expect(near(pos!.height, 50)).toBe(true)
  // No segment in Tuesday column (col 2) or any other column
  expect(countInColumn(html, 'T1', 0)).toBe(0) // Sunday
  expect(countInColumn(html, 'T1', 2)).toBe(0) // Tuesday
  expect(countInColumn(html, 'T1', 3)).toBe(0) // Wednesday
})

test('2: Mon 22:00–Tue 06:00 is in time grid in Mon col (top≈91.67% height≈8.33%) and Tue col (top≈0% height≈25%), not in all-day, no other columns', () => {
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T22:00:00Z', '2024-01-09T06:00:00Z', 'T2')],
    weekly: true,
  })
  const html = renderWeek(result)

  expect(isInAllDayRow(html, 'T2')).toBe(false)
  const monPos = getEventPos(html, 'T2', 1)
  expect(monPos).not.toBeNull()
  expect(near(monPos!.top, 91.67)).toBe(true)
  expect(near(monPos!.height, 8.33)).toBe(true)
  const tuePos = getEventPos(html, 'T2', 2)
  expect(tuePos).not.toBeNull()
  expect(near(tuePos!.top, 0)).toBe(true)
  expect(near(tuePos!.height, 25)).toBe(true)
  expect(countInColumn(html, 'T2', 0)).toBe(0) // Sunday
  expect(countInColumn(html, 'T2', 3)).toBe(0) // Wednesday
})

test('3: Mon 08:00–Mon 16:00 same-day shift stays in time grid', () => {
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T08:00:00Z', '2024-01-08T16:00:00Z', 'T3')],
    weekly: true,
  })
  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T3')).toBe(false)
  expect(getEventPos(html, 'T3', 1)).not.toBeNull()
})

test('4: event with allDay:true stays in all-day row', () => {
  const shiftWithAllDay = mkShift(
    '2024-01-08T08:00:00Z',
    '2024-01-08T16:00:00Z',
    'T4',
    { allDay: true } as unknown as Partial<Shift>,
  )
  const result = buildCalendarEvents({
    shifts: [shiftWithAllDay],
    weekly: true,
  })
  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T4')).toBe(true)
})

test('5: date-only event (both start and end at midnight) stays in all-day row', () => {
  // Both start and end are midnight → startAndEndAreDateOnly = true → all-day row
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T00:00:00Z', '2024-01-11T00:00:00Z', 'T5')],
    weekly: true,
  })
  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T5')).toBe(true)
})

test('6: Mon 00:00–Tue 00:00 (exactly 24 h) stays in all-day row', () => {
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T00:00:00Z', '2024-01-09T00:00:00Z', 'T6')],
    weekly: true,
  })
  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T6')).toBe(true)
})

test('7: Mon 08:00–Thu 08:00 (> 24 h) stays in all-day row', () => {
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T08:00:00Z', '2024-01-11T08:00:00Z', 'T7')],
    weekly: true,
  })
  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T7')).toBe(true)
})

test('8: multi-day tempSched and multi-day override keep all-day display', () => {
  const tempSched = mkTempSched(
    '2024-01-08T00:00:00Z',
    '2024-01-10T00:00:00Z',
    'T8ts',
  )
  const override = mkOverride('2024-01-08T00:00:00Z', '2024-01-10T00:00:00Z')
  const result = buildCalendarEvents({
    temporarySchedules: [tempSched],
    overrides: [override],
    weekly: true,
  })
  const html = renderWeek(result)
  // tempSched title is 'Temporary Schedule'
  expect(isInAllDayRow(html, 'Temporary Schedule')).toBe(true)
  // The tempSchedShift title is 'T8ts'
  expect(isInAllDayRow(html, 'T8ts')).toBe(true)
  // override title comes from overrideTitleFn default = 'Override'
  expect(isInAllDayRow(html, 'Override')).toBe(true)
})

test('9: month view matches independently constructed unsplit frozen-base events', () => {
  // On-call shifts from tests 1, 2, 6, 7 and 11.
  const shiftCases = [
    {
      title: 'T1',
      start: '2024-01-08T12:00:00Z',
      end: '2024-01-09T00:00:00Z',
    },
    {
      title: 'T2',
      start: '2024-01-08T22:00:00Z',
      end: '2024-01-09T06:00:00Z',
    },
    {
      title: 'T6',
      start: '2024-01-08T00:00:00Z',
      end: '2024-01-09T00:00:00Z',
    },
    {
      title: 'T7',
      start: '2024-01-08T08:00:00Z',
      end: '2024-01-11T08:00:00Z',
    },
    {
      title: 'T11',
      start: '2024-01-08T22:00:00Z',
      end: '2024-01-09T06:00:00Z',
    },
  ]

  for (const c of shiftCases) {
    const result = buildCalendarEvents({
      shifts: [mkShift(c.start, c.end, c.title)],
      weekly: false,
    })
    const frozenBase = [rawEvent(c.title, c.start, c.end)]
    expect(renderMonth(result)).toBe(renderMonthRaw(frozenBase))
  }

  // Overrides from tests 8 and 11.
  const overrideCases = [
    {
      id: 'o11',
      start: '2024-01-08T22:00:00Z',
      end: '2024-01-09T06:00:00Z',
    },
    {
      id: 'o8',
      start: '2024-01-08T00:00:00Z',
      end: '2024-01-10T00:00:00Z',
    },
  ]

  for (const c of overrideCases) {
    const result = buildCalendarEvents({
      overrides: [mkOverride(c.start, c.end, c.id)],
      weekly: false,
    })
    const frozenBase = [rawEvent('Override', c.start, c.end)]
    expect(renderMonth(result)).toBe(renderMonthRaw(frozenBase))
  }

  // Temporary schedules and their shifts from tests 8 and 11.
  const tempCases = [
    {
      start: '2024-01-08T00:00:00Z',
      end: '2024-01-10T00:00:00Z',
      shifts: [
        {
          title: 'T8ts',
          start: '2024-01-08T00:00:00Z',
          end: '2024-01-10T00:00:00Z',
        },
      ],
    },
    {
      start: '2024-01-08T00:00:00Z',
      end: '2024-01-10T00:00:00Z',
      shifts: [
        {
          title: 'T11ts',
          start: '2024-01-08T00:00:00Z',
          end: '2024-01-10T00:00:00Z',
        },
        {
          title: 'T11tss',
          start: '2024-01-08T22:00:00Z',
          end: '2024-01-09T06:00:00Z',
        },
      ],
    },
  ]

  for (const c of tempCases) {
    const tempSched = mkTempSched(c.start, c.end)
    for (const s of c.shifts) {
      tempSched.shifts.push({
        start: s.start,
        end: s.end,
        truncated: false,
        userID: `u-${s.title}`,
        user: {
          id: `u-${s.title}`,
          name: s.title,
          email: '',
          role: 'user' as const,
        } as unknown as User,
      })
    }

    const result = buildCalendarEvents({
      temporarySchedules: [tempSched],
      weekly: false,
    })
    const frozenBase = [
      rawEvent('Temporary Schedule', c.start, c.end),
      ...c.shifts.map((s) => rawEvent(s.title, s.start, s.end)),
    ]
    expect(renderMonth(result)).toBe(renderMonthRaw(frozenBase))
  }
})

test('10: shift ending at exactly 00:00 produces zero segments on the next day', () => {
  // Mon 22:00 to Tue 00:00: ends at midnight; no Tue segment
  const result1 = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T22:00:00Z', '2024-01-09T00:00:00Z', 'T10a')],
    weekly: true,
  })
  const html1 = renderWeek(result1)
  expect(isInAllDayRow(html1, 'T10a')).toBe(false)
  expect(countInColumn(html1, 'T10a', 2)).toBe(0) // no Tuesday segment

  // Mon 12:00 to Tue 00:00: ends at midnight; no Tue segment (same rule)
  const result2 = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T12:00:00Z', '2024-01-09T00:00:00Z', 'T10b')],
    weekly: true,
  })
  const html2 = renderWeek(result2)
  expect(countInColumn(html2, 'T10b', 2)).toBe(0)
})

test('11: override Mon 22:00–Tue 06:00 and tempSchedShift Mon 22:00–Tue 06:00 keep all-day display (rule 6)', () => {
  const override = mkOverride('2024-01-08T22:00:00Z', '2024-01-09T06:00:00Z')
  const tempSched = mkTempSched(
    '2024-01-08T00:00:00Z',
    '2024-01-10T00:00:00Z',
    'T11ts',
  )
  // Add a tempSchedShift Mon 22:00–Tue 06:00 inside the tempSched
  tempSched.shifts.push({
    start: '2024-01-08T22:00:00Z',
    end: '2024-01-09T06:00:00Z',
    truncated: false,
    userID: 'u3',
    user: {
      id: 'u3',
      name: 'T11tss',
      email: '',
      role: 'user' as const,
    } as unknown as User,
  })

  const result = buildCalendarEvents({
    overrides: [override],
    temporarySchedules: [tempSched],
    weekly: true,
  })
  const html = renderWeek(result)

  // override stays in all-day row (not split, not moved to time grid)
  expect(isInAllDayRow(html, 'Override')).toBe(true)
  // tempSchedShift stays in all-day row (not split)
  expect(isInAllDayRow(html, 'T11tss')).toBe(true)
})

test('12: segment identity — each segment preserves original start/end and _original reference', () => {
  // Split shift: Mon 22:00 to Tue 06:00 → two segments
  const result = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T22:00:00Z', '2024-01-09T06:00:00Z', 'T12')],
    weekly: true,
  })
  const segs = result.events.filter(
    (e) =>
      e.type === 'onCallShift' &&
      (e as { targetName?: string }).targetName === 'T12',
  )
  expect(segs.length).toBe(2)

  const origStart = new Date('2024-01-08T22:00:00Z')
  const origEnd = new Date('2024-01-09T06:00:00Z')

  for (const seg of segs) {
    // start and end are the original shift times
    expect(seg.start.getTime()).toBe(origStart.getTime())
    expect(seg.end.getTime()).toBe(origEnd.getTime())
    // _original references the original OnCallShiftEvent (which was built by buildCalendarEvents)
    expect(seg._original.start.getTime()).toBe(origStart.getTime())
    expect(seg._original.end.getTime()).toBe(origEnd.getTime())
    // segStart and segEnd are the per-day bounds
    expect(seg.segStart.getTime()).toBeLessThanOrEqual(seg.segEnd.getTime())
  }

  // Non-split shift: Mon 08:00–Mon 16:00 → single segment, segStart=start, segEnd=end
  const result2 = buildCalendarEvents({
    shifts: [mkShift('2024-01-08T08:00:00Z', '2024-01-08T16:00:00Z', 'T12b')],
    weekly: true,
  })
  const seg2 = result2.events.find(
    (e) =>
      e.type === 'onCallShift' &&
      (e as { targetName?: string }).targetName === 'T12b',
  )
  expect(seg2).toBeDefined()
  expect(seg2!.segStart.getTime()).toBe(seg2!.start.getTime())
  expect(seg2!.segEnd.getTime()).toBe(seg2!.end.getTime())
})

test('13: America/New_York Mon 12:00–Tue 00:00 local is one Monday time-grid segment, not split at 19:00 local', () => {
  inTimeZone('America/New_York', () => {
    const start = '2024-01-08T12:00:00-05:00'
    const end = '2024-01-09T00:00:00-05:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T13')],
      weekly: true,
    })

    // The old UTC-based splitter used Tuesday 00:00Z, which is Monday 19:00
    // local, and produced two segments.
    expect(result.events.length).toBe(1)
    expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
    expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime() - 1)

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T13')).toBe(false)
    const pos = getEventPos(html, 'T13', 1)
    expect(pos).not.toBeNull()
    expect(near(pos!.top, 50)).toBe(true)
    expect(near(pos!.height, 50)).toBe(true)
    expect(countInColumn(html, 'T13', 0)).toBe(0)
    expect(countInColumn(html, 'T13', 2)).toBe(0)
    expect(countInColumn(html, 'T13', 3)).toBe(0)
  })
})

test('14: America/New_York same-local-day Mon 15:00–21:00 stays one segment even though it crosses UTC midnight', () => {
  inTimeZone('America/New_York', () => {
    const start = '2024-01-08T15:00:00-05:00'
    const end = '2024-01-08T21:00:00-05:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T14')],
      weekly: true,
    })

    // 15:00–21:00 local is 20:00Z through 02:00Z the next UTC date.
    expect(result.events.length).toBe(1)
    expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
    expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime())

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T14')).toBe(false)
    const pos = getEventPos(html, 'T14', 1)
    expect(pos).not.toBeNull()
    expect(near(pos!.top, 62.5)).toBe(true)
    expect(near(pos!.height, 25)).toBe(true)
    expect(countInColumn(html, 'T14', 0)).toBe(0)
    expect(countInColumn(html, 'T14', 2)).toBe(0)
  })
})

test('15: Asia/Tokyo Mon 12:00–Tue 00:00 local is in the Monday time grid and has no Tuesday segment', () => {
  inTimeZone('Asia/Tokyo', () => {
    const start = '2024-01-08T12:00:00+09:00'
    const end = '2024-01-09T00:00:00+09:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T15')],
      weekly: true,
    })

    expect(result.events.length).toBe(1)
    expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
    expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime() - 1)

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T15')).toBe(false)
    const pos = getEventPos(html, 'T15', 1)
    expect(pos).not.toBeNull()
    expect(near(pos!.top, 50)).toBe(true)
    expect(near(pos!.height, 50)).toBe(true)
    expect(countInColumn(html, 'T15', 0)).toBe(0)
    expect(countInColumn(html, 'T15', 2)).toBe(0)
  })
})

test('16: Asia/Tokyo Mon 22:00–Tue 06:00 local is in the time grid on Monday and Tuesday', () => {
  inTimeZone('Asia/Tokyo', () => {
    const start = '2024-01-08T22:00:00+09:00'
    const end = '2024-01-09T06:00:00+09:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T16')],
      weekly: true,
    })

    expect(result.events.length).toBe(2)
    const localMidnight = new Date('2024-01-09T00:00:00+09:00').getTime()
    expect(result.events[0].segEnd.getTime()).toBe(localMidnight - 1)
    expect(result.events[1].segStart.getTime()).toBe(localMidnight)

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T16')).toBe(false)
    const monPos = getEventPos(html, 'T16', 1)
    expect(monPos).not.toBeNull()
    expect(near(monPos!.top, 91.67)).toBe(true)
    expect(near(monPos!.height, 8.33)).toBe(true)
    const tuePos = getEventPos(html, 'T16', 2)
    expect(tuePos).not.toBeNull()
    expect(near(tuePos!.top, 0)).toBe(true)
    expect(near(tuePos!.height, 25)).toBe(true)
    expect(countInColumn(html, 'T16', 0)).toBe(0)
    expect(countInColumn(html, 'T16', 3)).toBe(0)
  })
})

test('17: America/New_York DST spring-forward date-only day (23 elapsed hours) stays in the all-day row and is not split', () => {
  inTimeZone('America/New_York', () => {
    const start = '2024-03-10T00:00:00-05:00'
    const end = '2024-03-11T00:00:00-04:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T17')],
      weekly: true,
    })

    // This local midnight-to-midnight day is 23 elapsed hours. It must not be
    // treated as a timed shift merely because its duration is less than 24h.
    expect(result.events.length).toBe(1)
    expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
    expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime())

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T17')).toBe(true)
    expect(countInColumn(html, 'T17', 0)).toBe(0)
    expect(countInColumn(html, 'T17', 1)).toBe(0)
  })
})

test('18: America/New_York DST fall-back date-only day (25 elapsed hours) stays in the all-day row and is not split', () => {
  inTimeZone('America/New_York', () => {
    const start = '2024-11-03T00:00:00-04:00'
    const end = '2024-11-04T00:00:00-05:00'
    const result = buildCalendarEvents({
      shifts: [mkShift(start, end, 'T18')],
      weekly: true,
    })

    // This local midnight-to-midnight day is 25 elapsed hours.
    expect(result.events.length).toBe(1)
    expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
    expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime())

    const html = renderWeek(result, weekStartFor(start))
    expect(isInAllDayRow(html, 'T18')).toBe(true)
    expect(countInColumn(html, 'T18', 0)).toBe(0)
    expect(countInColumn(html, 'T18', 1)).toBe(0)
  })
})

test('19: a midnight-crossing event with allDay:true stays in the all-day row and is not split', () => {
  const start = '2024-01-08T22:00:00Z'
  const end = '2024-01-09T06:00:00Z'
  const shiftWithAllDay = mkShift(start, end, 'T19', {
    allDay: true,
  } as unknown as Partial<Shift>)
  const result = buildCalendarEvents({
    shifts: [shiftWithAllDay],
    weekly: true,
  })

  expect(result.events.length).toBe(1)
  expect(result.events[0].segStart.getTime()).toBe(new Date(start).getTime())
  expect(result.events[0].segEnd.getTime()).toBe(new Date(end).getTime())

  const html = renderWeek(result)
  expect(isInAllDayRow(html, 'T19')).toBe(true)
  expect(countInColumn(html, 'T19', 1)).toBe(0)
  expect(countInColumn(html, 'T19', 2)).toBe(0)
})
