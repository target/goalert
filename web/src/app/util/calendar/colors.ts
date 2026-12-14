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

// palettes holds the event background colors for each theme mode, the order
// keeps neighboring entries visually distinct.
export const palettes: Record<Mode, string[]> = {
  light: hues.map((h) => h[700]),
  dark: hues.map((h) => h[300]),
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
// Each key starts at a palette entry derived from its hash, so a user tends
// to keep the same color across views, dates and schedules. If that entry is
// already taken by another key, the next free one is used instead, so colors
// are unique as long as there are no more keys than palette entries.
export function getEventColors(
  keys: string[],
  mode: Mode,
): Record<string, string> {
  const palette = palettes[mode]
  const used: boolean[] = []
  const colors: Record<string, string> = {}

  const sorted = Array.from(new Set(keys)).sort()
  sorted.forEach((key, n) => {
    let idx = hashString(key) % palette.length
    // once every entry is taken, fall back to the hashed one
    if (n % palette.length === 0) used.length = 0
    while (used[idx]) idx = (idx + 1) % palette.length
    used[idx] = true
    colors[key] = palette[idx]
  })

  return colors
}
