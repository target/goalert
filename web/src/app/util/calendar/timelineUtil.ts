// Span is a period of time, start and end are in milliseconds.
export interface Span {
  start: number
  end: number
}

// TimelineBar is the position of a span on a timeline, as fractions (0-1) of
// its width.
export interface TimelineBar {
  left: number
  width: number
}

// getBar returns the position of span within range, clipped to it, or null if
// they don't overlap.
export function getBar(span: Span, range: Span): TimelineBar | null {
  const total = range.end - range.start
  if (total <= 0) return null

  const start = Math.max(span.start, range.start)
  const end = Math.min(span.end, range.end)
  if (end <= start) return null

  return { left: (start - range.start) / total, width: (end - start) / total }
}

// getLanes returns a lane index for each of the given spans, in the same
// order, so that spans sharing a lane never overlap. Spans are placed in the
// first free lane, earliest first.
export function getLanes(spans: Span[]): number[] {
  const lanes: number[] = new Array(spans.length).fill(0)
  const laneEnds: number[] = []

  spans
    .map((span, idx) => ({ span, idx }))
    .sort((a, b) => a.span.start - b.span.start || a.span.end - b.span.end)
    .forEach(({ span, idx }) => {
      let lane = laneEnds.findIndex((end) => end <= span.start)
      if (lane === -1) lane = laneEnds.length

      laneEnds[lane] = span.end
      lanes[idx] = lane
    })

  return lanes
}

// getGaps returns the parts of range that are not covered by any of the given
// spans, in order.
export function getGaps(spans: Span[], range: Span): Span[] {
  const gaps: Span[] = []
  let cursor = range.start

  spans
    .filter((s) => s.end > range.start && s.start < range.end)
    .sort((a, b) => a.start - b.start)
    .forEach((s) => {
      if (s.start > cursor) gaps.push({ start: cursor, end: s.start })
      cursor = Math.max(cursor, s.end)
    })

  if (cursor < range.end) gaps.push({ start: cursor, end: range.end })

  return gaps
}

// trimLeadingGaps drops the past part of the gaps that have no span before
// them: there is nothing to tell an uncovered period from missing data.
export function trimLeadingGaps(
  gaps: Span[],
  spans: Span[],
  now: number,
): Span[] {
  const first = Math.min(...spans.map((s) => s.start))
  return gaps
    .map((g) => (g.start < first ? { ...g, start: Math.max(g.start, now) } : g))
    .filter((g) => g.start < g.end)
}
