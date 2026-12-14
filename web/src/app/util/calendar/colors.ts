import {
  amber,
  blue,
  brown,
  cyan,
  deepOrange,
  green,
  lime,
  pink,
  purple,
  teal,
} from '@mui/material/colors'

type Mode = 'light' | 'dark'

const hues = [
  blue,
  deepOrange,
  teal,
  purple,
  green,
  pink,
  brown,
  cyan,
  lime,
  amber,
]

// palettes holds the event background colors for each theme mode: one entry
// per hue in the main shade for that mode, followed by one entry per hue in a
// second shade. The order keeps neighboring entries visually distinct.
export const palettes: Record<Mode, string[]> = {
  light: [...hues.map((h) => h[700]), ...hues.map((h) => h[300])],
  dark: [...hues.map((h) => h[300]), ...hues.map((h) => h[700])],
}

// hashString returns a stable, non-negative 32-bit hash (FNV-1a) of s.
export function hashString(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

// getEventColors returns a background color for each of the given keys
// (e.g., user IDs).
//
// Each key starts at the hue derived from its hash, so a user tends to keep
// the same color across views, dates and schedules. If that entry is already
// taken by another key, the next free hue is used instead, and the second
// shades are only used once every hue is taken. Colors are unique as long as
// there are no more keys than palette entries.
export function getEventColors(
  keys: string[],
  mode: Mode,
): Record<string, string> {
  const palette = palettes[mode]
  const used: boolean[] = []
  const colors: Record<string, string> = {}

  const sorted = Array.from(new Set(keys)).sort()
  sorted.forEach((key, n) => {
    // once every entry is taken, start over
    if (n % palette.length === 0) used.length = 0

    const start = hashString(key) % hues.length
    for (let i = 0; i < palette.length; i++) {
      const shade = Math.floor(i / hues.length)
      const idx = shade * hues.length + ((start + i) % hues.length)
      if (used[idx]) continue

      used[idx] = true
      colors[key] = palette[idx]
      break
    }
  })

  return colors
}

// getColorKey returns the key used to pick the color of a shift: the user, or
// the schedule when showing a single user's shifts across schedules.
export function getColorKey(s: {
  userID?: string
  user?: { id: string } | null
  targetID?: string
}): string | undefined {
  return s.user?.id || s.userID || s.targetID
}
