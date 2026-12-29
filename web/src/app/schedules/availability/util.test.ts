import { DateTime } from 'luxon'
import { makeShifts, pollStatus, suggestAssignments } from './util'

describe('makeShifts', () => {
  it('should create back-to-back shifts', () => {
    const shifts = makeShifts('2030-01-06T10:00:00Z', 1, 'weeks', 3, 'UTC')

    expect(shifts).toHaveLength(3)
    expect(DateTime.fromISO(shifts[0].start).toUTC().toISO()).toEqual(
      '2030-01-06T10:00:00.000Z',
    )
    expect(shifts[0].end).toEqual(shifts[1].start)
    expect(shifts[1].end).toEqual(shifts[2].start)
    expect(DateTime.fromISO(shifts[2].end).toUTC().toISO()).toEqual(
      '2030-01-27T10:00:00.000Z',
    )
  })

  it('should keep the local start time across a DST change', () => {
    // US DST begins March 10, 2030.
    const zone = 'America/Chicago'
    const start = DateTime.fromObject(
      { year: 2030, month: 3, day: 4, hour: 9 },
      { zone },
    ).toISO() as string

    const shifts = makeShifts(start, 1, 'weeks', 2, zone)

    expect(shifts).toHaveLength(2)
    for (const s of shifts) {
      expect(DateTime.fromISO(s.start, { zone }).hour).toEqual(9)
      expect(DateTime.fromISO(s.end, { zone }).hour).toEqual(9)
    }
    // the first shift is an hour short of a full week
    expect(
      DateTime.fromISO(shifts[0].end)
        .diff(DateTime.fromISO(shifts[0].start))
        .as('hours'),
    ).toEqual(7 * 24 - 1)
  })

  it('should support multi-day shifts', () => {
    const shifts = makeShifts('2030-01-06T00:00:00Z', 2, 'days', 2, 'UTC')

    expect(DateTime.fromISO(shifts[1].end).toUTC().toISO()).toEqual(
      '2030-01-10T00:00:00.000Z',
    )
  })

  it('should return nothing for invalid input', () => {
    expect(makeShifts('', 1, 'weeks', 3, 'UTC')).toEqual([])
    expect(makeShifts('2030-01-06T10:00:00Z', 0, 'weeks', 3, 'UTC')).toEqual([])
    expect(makeShifts('2030-01-06T10:00:00Z', 1, 'weeks', 0, 'UTC')).toEqual([])
    expect(makeShifts('2030-01-06T10:00:00Z', 1.5, 'weeks', 2, 'UTC')).toEqual(
      [],
    )
  })
})

describe('suggestAssignments', () => {
  const shifts = [{ id: 's1' }, { id: 's2' }, { id: 's3' }, { id: 's4' }]

  it('should only assign users to shifts they can cover', () => {
    const responses = [
      { userID: 'a', availableShiftIDs: ['s1', 's2'] },
      { userID: 'b', availableShiftIDs: ['s2', 's3'] },
      { userID: 'c', availableShiftIDs: ['s4'] },
    ]

    const res = suggestAssignments(shifts, responses)

    for (const [shiftID, userID] of Object.entries(res)) {
      const resp = responses.find((r) => r.userID === userID)
      expect(resp?.availableShiftIDs).toContain(shiftID)
    }
    expect(Object.keys(res).sort()).toEqual(['s1', 's2', 's3', 's4'])
  })

  it('should spread shifts evenly', () => {
    const all = ['s1', 's2', 's3', 's4']
    const res = suggestAssignments(shifts, [
      { userID: 'a', availableShiftIDs: all },
      { userID: 'b', availableShiftIDs: all },
    ])

    const counts = Object.values(res).reduce<Record<string, number>>(
      (acc, id) => ({ ...acc, [id]: (acc[id] ?? 0) + 1 }),
      {},
    )
    expect(counts).toEqual({ a: 2, b: 2 })
  })

  it('should fill the hardest shifts first', () => {
    // Only `a` can cover s1, so `a` should not be used up on s2.
    const res = suggestAssignments(
      [{ id: 's2' }, { id: 's1' }],
      [
        { userID: 'a', availableShiftIDs: ['s1', 's2'] },
        { userID: 'b', availableShiftIDs: ['s2'] },
      ],
    )

    expect(res).toEqual({ s1: 'a', s2: 'b' })
  })

  it('should avoid back-to-back shifts for the same user', () => {
    const all = ['s1', 's2', 's3', 's4']
    const res = suggestAssignments(shifts, [
      { userID: 'a', availableShiftIDs: all },
      { userID: 'b', availableShiftIDs: all },
    ])

    expect(res.s1).not.toEqual(res.s2)
    expect(res.s2).not.toEqual(res.s3)
    expect(res.s3).not.toEqual(res.s4)
  })

  it('should give extra shifts to the most flexible user', () => {
    // 3 shifts, 2 users: someone needs to take 2.
    const res = suggestAssignments(
      [{ id: 's1' }, { id: 's2' }, { id: 's3' }],
      [
        { userID: 'a', availableShiftIDs: ['s1', 's2', 's3'] },
        { userID: 'b', availableShiftIDs: ['s2', 's3'] },
      ],
    )

    expect(res).toEqual({ s1: 'a', s2: 'b', s3: 'a' })
  })

  it('should leave out shifts nobody can cover', () => {
    const res = suggestAssignments(shifts, [
      { userID: 'a', availableShiftIDs: ['s1'] },
      { userID: 'b', availableShiftIDs: [] },
    ])

    expect(res).toEqual({ s1: 'a' })
  })
})

describe('pollStatus', () => {
  it('should report the status of a poll', () => {
    expect(pollStatus({})).toEqual('open')
    expect(pollStatus({ closedAt: '2030-01-06T10:00:00Z' })).toEqual('closed')
    expect(
      pollStatus({
        closedAt: '2030-01-06T10:00:00Z',
        appliedAt: '2030-01-06T10:00:00Z',
      }),
    ).toEqual('applied')
  })
})
