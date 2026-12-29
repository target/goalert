import { DateTime } from 'luxon'

export type ShiftUnit = 'days' | 'weeks'

export interface ShiftRange {
  start: string
  end: string
}

export const MAX_SHIFTS = 60

/*
 * makeShifts returns `count` back-to-back shifts, each `length` units long,
 * beginning at `start`.
 *
 * Shift boundaries are calculated in the provided zone, so a shift that starts
 * at 09:00 will continue to start at 09:00 across a daylight-saving change.
 */
export function makeShifts(
  start: string,
  length: number,
  unit: ShiftUnit,
  count: number,
  zone: string,
): ShiftRange[] {
  const first = DateTime.fromISO(start, { zone })
  if (!first.isValid) return []
  if (!Number.isInteger(length) || length < 1) return []
  if (!Number.isInteger(count) || count < 1) return []

  const result: ShiftRange[] = []
  for (let i = 0; i < Math.min(count, MAX_SHIFTS); i++) {
    result.push({
      start: first
        .plus({ [unit]: i * length })
        .toUTC()
        .toISO() as string,
      end: first
        .plus({ [unit]: (i + 1) * length })
        .toUTC()
        .toISO() as string,
    })
  }

  return result
}

export interface SuggestShift {
  id: string
}

export interface SuggestResponse {
  userID: string
  availableShiftIDs: ReadonlyArray<string>
}

/*
 * suggestAssignments picks one available user for each shift, spreading shifts
 * as evenly as the answers allow.
 *
 * Shifts with the fewest available users are filled first. For each shift, the
 * available user is picked by (in order):
 *
 * 1. the fewest shifts so far
 * 2. not already picked for the shift right before or after
 * 3. for a first shift, the user available for the fewest shifts (they are the
 *    hardest to place); for additional shifts, the user available for the most
 *
 * Shifts nobody can cover are left out. It returns a map of shift ID to user ID.
 */
export function suggestAssignments(
  shifts: ReadonlyArray<SuggestShift>,
  responses: ReadonlyArray<SuggestResponse>,
): Record<string, string> {
  const available = (shiftID: string): SuggestResponse[] =>
    responses.filter((r) => r.availableShiftIDs.includes(shiftID))

  const order = shifts
    .map((s, idx) => ({ id: s.id, idx, users: available(s.id) }))
    .sort((a, b) => a.users.length - b.users.length || a.idx - b.idx)

  const base = MAX_SHIFTS + 1
  const assigned: Record<string, number> = {}
  const result: Record<string, string> = {}
  for (const shift of order) {
    const neighbors = [shifts[shift.idx - 1], shifts[shift.idx + 1]]
      .filter((s) => s)
      .map((s) => result[s.id])

    let best: { userID: string; score: number } | null = null
    for (const r of shift.users) {
      const count = assigned[r.userID] ?? 0
      const flexibility = Math.min(r.availableShiftIDs.length, MAX_SHIFTS)
      const score =
        count * base * base +
        (neighbors.includes(r.userID) ? base : 0) +
        (count === 0 ? flexibility : MAX_SHIFTS - flexibility)
      if (best === null || score < best.score) {
        best = { userID: r.userID, score }
      }
    }
    if (best === null) continue

    result[shift.id] = best.userID
    assigned[best.userID] = (assigned[best.userID] ?? 0) + 1
  }

  return result
}

export type PollStatus = 'open' | 'applied' | 'closed'

export function pollStatus(poll: {
  closedAt?: string | null
  appliedAt?: string | null
}): PollStatus {
  if (poll.appliedAt) return 'applied'
  if (poll.closedAt) return 'closed'
  return 'open'
}

export const pollStatusLabel: Record<PollStatus, string> = {
  open: 'Open',
  applied: 'Applied',
  closed: 'Closed',
}

/* fmtDay returns a short date for the time in the given zone, e.g. `Dec 6`. */
export function fmtDay(iso: string, zone: string): string {
  return DateTime.fromISO(iso, { zone }).toLocaleString({
    month: 'short',
    day: 'numeric',
  })
}

/* fmtFull returns the date, weekday, and time in the given zone. */
export function fmtFull(iso: string, zone: string): string {
  return DateTime.fromISO(iso, { zone }).toLocaleString({
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/* fmtRange returns a short description of the range covered by the shifts. */
export function fmtRange(
  shifts: ReadonlyArray<ShiftRange>,
  zone: string,
): string {
  if (shifts.length === 0) return ''
  return `${fmtDay(shifts[0].start, zone)} to ${fmtDay(
    shifts[shifts.length - 1].end,
    zone,
  )}`
}
