import React from 'react'
import makeStyles from '@mui/styles/makeStyles'
import { alpha, Theme, useTheme } from '@mui/material/styles'
import Typography from '@mui/material/Typography'
import { DateTime } from 'luxon'
import CalendarEventWrapper from './CalendarEventWrapper'
import {
  OnCallShiftEvent,
  OverrideEvent,
  ScheduleCalendarEvent,
  TempSchedEvent,
  TempSchedShiftEvent,
} from './Calendar'
import { getColorKey } from './colors'
import {
  getBar,
  getGaps,
  getLanes,
  Span,
  trimLeadingGaps,
} from './timelineUtil'

const nameWidth = 140
const laneHeight = 28
const laneGap = 4
const rowPadding = 6
// minimum distance between two time labels, as a fraction of the width
const minLabelDistance = 0.07
// shorter gaps are ignored, queried shifts end just before the next day
const minGapMs = 2 * 60 * 1000

function hatch(color: string): string {
  return `repeating-linear-gradient(135deg, ${color} 0 4px, transparent 4px 8px)`
}

const useStyles = makeStyles((theme: Theme) => ({
  scroll: {
    overflowX: 'auto',
  },
  timeline: {
    minWidth: 720,
    fontFamily: theme.typography.body2.fontFamily,
    fontSize: theme.typography.body2.fontSize,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: `${nameWidth}px minmax(0, 1fr)`,
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  headerRow: {
    borderTop: 'none',
  },
  onCallRow: {
    backgroundColor: theme.palette.action.hover,
  },
  name: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(0, 1, 0, 0.5),
    fontWeight: theme.typography.fontWeightMedium,
    overflow: 'hidden',
  },
  nameText: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  dot: {
    flex: 'none',
    width: 10,
    height: 10,
    borderRadius: '50%',
  },
  track: {
    position: 'relative',
    borderRight: `1px solid ${theme.palette.divider}`,
  },
  days: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
  },
  day: {
    borderLeft: `1px solid ${theme.palette.divider}`,
    minWidth: 0,
  },
  today: {
    backgroundColor: theme.palette.action.selected,
  },
  headerDays: {
    display: 'flex',
    borderRight: `1px solid ${theme.palette.divider}`,
  },
  headerDay: {
    borderLeft: `1px solid ${theme.palette.divider}`,
    minWidth: 0,
    padding: theme.spacing(0.5, 0, 0.5, 0),
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  headerDayLabel: {
    paddingLeft: theme.spacing(0.5),
    fontWeight: theme.typography.fontWeightMedium,
  },
  headerToday: {
    color: theme.palette.primary.main,
  },
  ticks: {
    display: 'flex',
    color: theme.palette.text.secondary,
    fontSize: '0.65rem',
  },
  tick: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 2,
    borderLeft: `1px solid ${theme.palette.divider}`,
    '&:first-child': {
      borderLeft: 'none',
    },
  },
  bar: {
    position: 'absolute',
    boxSizing: 'border-box',
    height: laneHeight,
    lineHeight: `${laneHeight}px`,
    minWidth: 4,
    // no padding, so short shifts keep their real width
    textIndent: theme.spacing(0.75),
    borderRadius: 4,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    '&:focus-visible': {
      outline: `2px solid ${theme.palette.primary.main}`,
      outlineOffset: 1,
    },
  },
  overrideShift: {
    boxShadow: `inset 0 0 0 2px ${theme.palette.secondary.main}`,
  },
  removed: {
    background: hatch(alpha(theme.palette.text.primary, 0.25)),
    boxShadow: `inset 0 0 0 1px ${theme.palette.divider}`,
  },
  gap: {
    background: hatch(alpha(theme.palette.error.main, 0.6)),
    cursor: 'default',
  },
  strip: {
    position: 'absolute',
    bottom: 0,
    height: 6,
    minWidth: 4,
    backgroundColor: theme.palette.secondary.main,
    cursor: 'pointer',
  },
  timeLabel: {
    position: 'absolute',
    top: 2,
    transform: 'translateX(-50%)',
    color: theme.palette.text.secondary,
    fontSize: '0.7rem',
    whiteSpace: 'nowrap',
    '&::after': {
      content: '""',
      position: 'absolute',
      left: '50%',
      top: 16,
      height: 6,
      borderLeft: `1px solid ${theme.palette.text.secondary}`,
    },
  },
  now: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: theme.palette.primary.main,
    pointerEvents: 'none',
  },
  empty: {
    padding: theme.spacing(2, 0.5),
  },
}))

type ShiftEvent = OnCallShiftEvent | TempSchedShiftEvent

interface TimelineRow {
  key: string
  label: string
  shifts: ShiftEvent[]
  removed: OverrideEvent[]
  added: OverrideEvent[]
}

interface CalendarTimelineProps {
  events: ScheduleCalendarEvent[]
  start: DateTime
  end: DateTime

  // weekly shows the time of day in the header and at each handoff
  weekly: boolean

  eventColors: Record<string, string>

  // showGaps marks the periods when no one is on call
  showGaps: boolean

  loading?: boolean

  showScheduleLink?: boolean
}

function toSpan(e: { start: Date; end: Date }): Span {
  return { start: e.start.getTime(), end: e.end.getTime() }
}

function pct(n: number): string {
  return n * 100 + '%'
}

function fmtRange(s: Span): string {
  const fmt = (ms: number): string =>
    DateTime.fromMillis(ms).toLocaleString(DateTime.DATETIME_MED)
  return `${fmt(s.start)} – ${fmt(s.end)}`
}

// CalendarTimeline shows on-call shifts as horizontal bars: one row with
// everyone who is on call, followed by one row per user (or per schedule).
export default function CalendarTimeline(
  props: CalendarTimelineProps,
): JSX.Element {
  const classes = useStyles()
  const theme = useTheme()
  const { events, start, end, weekly, eventColors, showScheduleLink } = props

  const range: Span = { start: start.toMillis(), end: end.toMillis() }
  const inRange = (e: ScheduleCalendarEvent): boolean =>
    getBar(toSpan(e), range) !== null

  const shifts = events.filter(
    (e): e is ShiftEvent =>
      (e.type === 'onCallShift' || e.type === 'tempSchedShift') && inRange(e),
  )
  const overrides = events.filter(
    (e): e is OverrideEvent => e.type === 'override' && inRange(e),
  )
  const tempScheds = events.filter(
    (e): e is TempSchedEvent => e.type === 'tempSched' && inRange(e),
  )

  const days: DateTime[] = []
  for (let d = start; d < end; d = d.plus({ days: 1 })) days.push(d)
  const now = DateTime.local()
  const nowBar = getBar({ start: now.toMillis(), end: range.end }, range)
  const showNow = now.toMillis() >= range.start && nowBar !== null

  // rows, one per user (or per schedule on the user shifts calendar)
  const rowsByKey: Record<string, TimelineRow> = {}
  const getRow = (key: string, label: string): TimelineRow => {
    if (!rowsByKey[key]) {
      rowsByKey[key] = { key, label, shifts: [], removed: [], added: [] }
    }
    return rowsByKey[key]
  }
  shifts.forEach((e) => {
    const label =
      e.user?.name ??
      e.targetName ??
      (typeof e.title === 'string' ? e.title : '')
    getRow(getColorKey(e) ?? '', label).shifts.push(e)
  })
  overrides.forEach((e) => {
    const { addUser, removeUser } = e.override
    if (removeUser) {
      getRow(removeUser.id, removeUser.name).removed.push(e)
    } else if (addUser) {
      getRow(addUser.id, addUser.name).added.push(e)
    }
  })
  const rows = Object.values(rowsByKey).sort((a, b) =>
    a.label.localeCompare(b.label),
  )

  const isOverrideShift = (e: ShiftEvent): boolean => {
    const s = toSpan(e)
    return overrides.some((o) => {
      const os = toSpan(o)
      return (
        o.override.addUser?.id === getColorKey(e) &&
        os.start < s.end &&
        os.end > s.start
      )
    })
  }

  const shiftSpans = shifts.map(toSpan)
  const lanes = getLanes(shiftSpans)
  const laneCount = Math.max(1, ...lanes.map((l) => l + 1))
  // past shifts come from the on-call history, which is deleted after a
  // while: without any shift before it, a past gap may only be missing data
  const gaps =
    props.showGaps && !props.loading
      ? trimLeadingGaps(
          getGaps(shiftSpans, range),
          shiftSpans,
          now.toMillis(),
        ).filter((g) => g.end - g.start >= minGapMs)
      : []

  // time labels at each handoff, skipping those too close to the previous one
  const labels: number[] = []
  if (weekly) {
    const times = [...shiftSpans, ...gaps]
      .map((s) => s.start)
      .filter((t) => t > range.start && t < range.end)
      .sort((a, b) => a - b)
    times.forEach((t) => {
      const prev = labels[labels.length - 1]
      const tooClose =
        prev !== undefined &&
        (t - prev) / (range.end - range.start) < minLabelDistance
      if (!tooClose) labels.push(t)
    })
  }

  const labelsHeight = weekly ? 22 : rowPadding
  const onCallHeight =
    labelsHeight + laneCount * (laneHeight + laneGap) + rowPadding + 2

  function renderDays(): JSX.Element {
    return (
      <div className={classes.days}>
        {days.map((d) => (
          <div
            key={d.toISODate()}
            className={
              classes.day + (d.hasSame(now, 'day') ? ' ' + classes.today : '')
            }
            style={{ flex: d.plus({ days: 1 }).diff(d).as('hours') }}
          />
        ))}
      </div>
    )
  }

  function renderNow(): React.ReactNode {
    if (!showNow || !nowBar) return null
    return (
      <div
        className={classes.now}
        style={{ left: pct(nowBar.left) }}
        data-cy='timeline-now'
      />
    )
  }

  function renderShift(
    e: ShiftEvent,
    key: string,
    top: number,
    label: string,
  ): React.ReactNode {
    const bar = getBar(toSpan(e), range)
    if (!bar) return null

    const backgroundColor =
      eventColors[getColorKey(e) ?? ''] ?? theme.palette.primary.main

    return (
      <CalendarEventWrapper
        key={key}
        event={e}
        showScheduleLink={showScheduleLink}
      >
        <div
          className={
            classes.bar +
            (isOverrideShift(e) ? ' ' + classes.overrideShift : '')
          }
          data-cy='timeline-shift'
          title={`${label}: ${fmtRange(toSpan(e))}`}
          style={{
            left: pct(bar.left),
            width: pct(bar.width),
            top,
            backgroundColor,
            color: theme.palette.getContrastText(backgroundColor),
          }}
        >
          {label}
        </div>
      </CalendarEventWrapper>
    )
  }

  function renderHeader(): JSX.Element {
    // short hour labels (e.g., 6am or 06), midnight is the day itself
    const ticks = [0, 6, 12, 18].map((hour) =>
      hour === 0
        ? ''
        : DateTime.fromObject({ hour })
            .toLocaleString({ hour: 'numeric' })
            .replace(/\s/g, '')
            .toLowerCase(),
    )

    return (
      <div className={classes.row + ' ' + classes.headerRow}>
        <div />
        <div className={classes.headerDays}>
          {days.map((d) => (
            <div
              key={d.toISODate()}
              className={
                classes.headerDay +
                (d.hasSame(now, 'day') ? ' ' + classes.headerToday : '')
              }
              style={{ flex: d.plus({ days: 1 }).diff(d).as('hours') }}
            >
              <div className={classes.headerDayLabel}>
                {d.toFormat(weekly ? 'ccc d' : 'd')}
              </div>
              {weekly && (
                <div className={classes.ticks} aria-hidden>
                  {ticks.map((t, idx) => (
                    <span key={idx} className={classes.tick}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  function renderOnCallRow(): JSX.Element {
    return (
      <div className={classes.row + ' ' + classes.onCallRow}>
        <div className={classes.name}>
          <span className={classes.nameText}>On call</span>
        </div>
        <div
          className={classes.track}
          style={{ height: onCallHeight }}
          data-cy='timeline-on-call'
        >
          {renderDays()}
          {labels.map((t) => (
            <span
              key={t}
              className={classes.timeLabel}
              style={{
                left: pct(
                  (
                    getBar({ start: t, end: range.end }, range) as {
                      left: number
                    }
                  ).left,
                ),
              }}
            >
              {DateTime.fromMillis(t).toLocaleString(DateTime.TIME_SIMPLE)}
            </span>
          ))}
          {gaps.map((g) => {
            const bar = getBar(g, range)
            if (!bar) return null
            return (
              <div
                key={g.start}
                className={classes.bar + ' ' + classes.gap}
                data-cy='timeline-gap'
                title={`No one on call: ${fmtRange(g)}`}
                aria-label={`No one on call: ${fmtRange(g)}`}
                style={{
                  left: pct(bar.left),
                  width: pct(bar.width),
                  top: labelsHeight,
                }}
              />
            )
          })}
          {shifts.map((e, idx) =>
            renderShift(
              e,
              `${idx}`,
              labelsHeight + lanes[idx] * (laneHeight + laneGap),
              rowsByKey[getColorKey(e) ?? '']?.label ?? '',
            ),
          )}
          {tempScheds.map((e, idx) => {
            const bar = getBar(toSpan(e), range)
            if (!bar) return null
            return (
              <CalendarEventWrapper key={idx} event={e}>
                <div
                  className={classes.strip}
                  title={`Temporary Schedule: ${fmtRange(toSpan(e))}`}
                  style={{ left: pct(bar.left), width: pct(bar.width) }}
                />
              </CalendarEventWrapper>
            )
          })}
          {renderNow()}
        </div>
      </div>
    )
  }

  function renderRow(row: TimelineRow): JSX.Element {
    // weekly: day of the week and time, or the date when outside the range
    const fmtTime = (d: Date): string => {
      const dt = DateTime.fromJSDate(d)
      const date = dt.toLocaleString({ month: 'short', day: 'numeric' })
      if (!weekly) return date

      const time = dt.toLocaleString(DateTime.TIME_SIMPLE)
      if (dt < start || dt > end) return `${date}, ${time}`
      return `${dt.toFormat('ccc')} ${time}`
    }

    return (
      <div key={row.key} className={classes.row} data-cy='timeline-row'>
        <div className={classes.name} title={row.label}>
          <span
            className={classes.dot}
            style={{
              backgroundColor:
                eventColors[row.key] ?? theme.palette.primary.main,
            }}
          />
          <span className={classes.nameText}>{row.label}</span>
        </div>
        <div
          className={classes.track}
          style={{ height: laneHeight + rowPadding * 2 }}
        >
          {renderDays()}
          {row.removed.map((e, idx) => {
            const bar = getBar(toSpan(e), range)
            if (!bar) return null
            return (
              <CalendarEventWrapper key={`removed-${idx}`} event={e}>
                <div
                  className={classes.bar + ' ' + classes.removed}
                  data-cy='timeline-removed'
                  title={`Override: ${fmtRange(toSpan(e))}`}
                  style={{
                    left: pct(bar.left),
                    width: pct(bar.width),
                    top: rowPadding,
                  }}
                />
              </CalendarEventWrapper>
            )
          })}
          {row.added.map((e, idx) => {
            const bar = getBar(toSpan(e), range)
            if (!bar) return null
            return (
              <CalendarEventWrapper key={`added-${idx}`} event={e}>
                <div
                  className={classes.strip}
                  data-cy='timeline-added'
                  title={`Override: ${fmtRange(toSpan(e))}`}
                  style={{ left: pct(bar.left), width: pct(bar.width) }}
                />
              </CalendarEventWrapper>
            )
          })}
          {row.shifts.map((e, idx) => {
            // shifts are cut at the end of the queried period
            const continues =
              (e.type === 'onCallShift' && e.truncated) ||
              e.end.getTime() >= range.end - minGapMs
            return renderShift(
              e,
              `shift-${idx}`,
              rowPadding,
              continues
                ? `${fmtTime(e.start)} →`
                : `${fmtTime(e.start)} – ${fmtTime(e.end)}`,
            )
          })}
          {renderNow()}
        </div>
      </div>
    )
  }

  return (
    <div className={classes.scroll}>
      <div className={classes.timeline} data-cy='calendar-timeline'>
        {renderHeader()}
        {renderOnCallRow()}
        {rows.map(renderRow)}
        {rows.length === 0 && !props.loading && (
          <Typography
            className={classes.empty}
            variant='body2'
            color='textSecondary'
          >
            No shifts.
          </Typography>
        )}
      </div>
    </div>
  )
}
