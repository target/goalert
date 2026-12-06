import React, {
  ReactNode,
  useContext,
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'

/*
 * Theme provider.
 *
 * The public API is unchanged (same context shape, same localStorage keys),
 * but there is no MUI theme involved any more: the mode is applied as a `dark`
 * class on <html> (which tailwind.css's `.dark` block and the `dark:` variant
 * key off) and the chosen accent is applied as inline CSS custom properties on
 * <html>, so `bg-brand`/`text-ink`/... just follow along.
 */

export type ThemeMode = 'dark' | 'light' | 'system'
export type ResolvedThemeMode = 'dark' | 'light'

/** Kept as an alias of `ThemeMode` for anything still using the old name. */
export type MUIThemeMode = ThemeMode

type ThemeModeOption = ThemeMode

interface ThemeProviderProps {
  children: ReactNode

  /**
   * Overrides the persisted/system mode. Used by Storybook's decorator to
   * render stories against a fixed background.
   */
  mode?: ThemeModeOption
}

interface ThemeContextParams {
  /** The persisted mode: `'dark'`, `'light'`, or `'system'`. */
  themeMode: string

  setThemeMode: (newMode: ThemeModeOption) => void
  sourceColor: string
  setSourceColor: (newColor: string) => void
}

const DARK_CLASS = 'dark'
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

/** Default accent, matching MUI's `blueGrey[500]` (the old default). */
export const DEFAULT_SOURCE_COLOR = '#607d8b'

/*
 * The four brand tokens tailwind.css declares. They are the only ones we
 * override; the `.dark` block supplies defaults for everything else, and
 * inline styles only win for the keys set here.
 */
type BrandTokens = {
  '--color-brand': string
  '--color-brand-strong': string
  '--color-brand-soft': string
  '--color-brand-ink': string
}

export const ThemeContext = React.createContext<ThemeContextParams>({
  themeMode: '',
  setThemeMode: (): void => {},
  sourceColor: '',
  setSourceColor: (): void => {},
})
ThemeContext.displayName = 'ThemeContext'

/*
 * --- colour math -----------------------------------------------------------
 *
 * Small, dependency-free HSL helpers. `@material/material-color-utilities`
 * gave us a full Material 3 tonal palette; we only need four tokens, so the
 * derived values are deliberately simple.
 */

type RGB = { r: number; g: number; b: number }
type HSL = { h: number; s: number; l: number }

function validHexColor(hex: string | null): boolean {
  if (!hex) return false
  return /^#[0-9A-F]{6}$/i.test(hex)
}

function hexToRGB(hex: string): RGB {
  const int = parseInt(hex.slice(1), 16)
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 }
}

function rgbToHSL({ r, g, b }: RGB): HSL {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255

  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const l = (max + min) / 2

  if (delta === 0) return { h: 0, s: 0, l }

  const s = delta / (1 - Math.abs(2 * l - 1))

  let h: number
  if (max === rn) h = ((gn - bn) / delta) % 6
  else if (max === gn) h = (bn - rn) / delta + 2
  else h = (rn - gn) / delta + 4

  return { h: ((h + 6) % 6) * 60, s, l }
}

function hslToHex({ h, s, l }: HSL): string {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (h % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))

  let rgb: [number, number, number]
  if (hp < 1) rgb = [c, x, 0]
  else if (hp < 2) rgb = [x, c, 0]
  else if (hp < 3) rgb = [0, c, x]
  else if (hp < 4) rgb = [0, x, c]
  else if (hp < 5) rgb = [x, 0, c]
  else rgb = [c, 0, x]

  const m = l - c / 2
  const toHex = (v: number): string =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')

  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

/** `amount` in [0,1]: 0 returns the original colour, 1 returns `target`. */
function mix(hex: string, target: string, amount: number): string {
  const a = hexToRGB(hex)
  const b = hexToRGB(target)
  const toHex = (v: number): string =>
    Math.round(v).toString(16).padStart(2, '0')

  const mixCh = (x: number, y: number): number => x + (y - x) * amount
  return `#${toHex(mixCh(a.r, b.r))}${toHex(mixCh(a.g, b.g))}${toHex(
    mixCh(a.b, b.b),
  )}`
}

/** Relative luminance (0-1), per WCAG. */
function luminance(hex: string): number {
  const { r, g, b } = hexToRGB(hex)
  const lin = (v: number): number => {
    const n = v / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Black or white, whichever reads better on `bg`. */
function contrastInk(bg: string): string {
  return luminance(bg) > 0.45 ? '#16191d' : '#ffffff'
}

function shiftLightness(hex: string, delta: number): string {
  const hsl = rgbToHSL(hexToRGB(hex))
  return hslToHex({ ...hsl, l: clamp01(hsl.l + delta) })
}

/**
 * Derives the brand tokens for a chosen accent colour.
 *
 * In dark mode the accent is lightened so it stays legible on a dark canvas,
 * and the "soft" background becomes a deep tint rather than a pale one.
 */
export function brandTokens(
  sourceColor: string,
  mode: ResolvedThemeMode,
): BrandTokens {
  const source = validHexColor(sourceColor) ? sourceColor : DEFAULT_SOURCE_COLOR

  if (mode === 'dark') {
    const hsl = rgbToHSL(hexToRGB(source))
    const base = hslToHex({ ...hsl, l: clamp01(Math.max(hsl.l, 0.62)) })
    return {
      '--color-brand': base,
      '--color-brand-strong': shiftLightness(base, 0.12),
      '--color-brand-soft': mix(base, '#0e1116', 0.78),
      '--color-brand-ink': contrastInk(base),
    }
  }

  return {
    '--color-brand': source,
    '--color-brand-strong': shiftLightness(source, -0.1),
    '--color-brand-soft': mix(source, '#ffffff', 0.86),
    '--color-brand-ink': contrastInk(source),
  }
}

/*
 * --- persistence -----------------------------------------------------------
 */

function loadTheme(): ThemeModeOption {
  if (!window.localStorage) return 'system'

  const theme = window.localStorage.getItem('theme')
  switch (theme) {
    case 'dark':
    case 'light':
      return theme
  }

  return 'system'
}

function saveThemeMode(theme: ThemeModeOption): void {
  if (!window.localStorage) return
  window.localStorage.setItem('theme', theme)
}

function loadThemeColor(): string {
  const savedColor = window.localStorage?.getItem('themeColor')
  return validHexColor(savedColor)
    ? (savedColor as string)
    : DEFAULT_SOURCE_COLOR
}

function saveThemeColor(hex: string): void {
  if (!window.localStorage) return
  window.localStorage.setItem('themeColor', hex)
}

/*
 * --- provider --------------------------------------------------------------
 */

const prefersDark = (): boolean =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia) &&
  window.matchMedia(DARK_MEDIA_QUERY).matches

/**
 * Applies/removes the `dark` class and the brand custom properties.
 *
 * Runs in a layout effect so the first paint already has the right colours.
 */
function useApplyTheme(mode: ResolvedThemeMode, sourceColor: string): void {
  useLayoutEffect(() => {
    const root = document.documentElement

    root.classList.toggle(DARK_CLASS, mode === 'dark')

    const tokens = brandTokens(sourceColor, mode)
    for (const [key, value] of Object.entries(tokens))
      root.style.setProperty(key, value)
  }, [mode, sourceColor])
}

/**
 * Watches `prefers-color-scheme`, so `'system'` mode follows the OS.
 * Returns undefined when the environment has no `matchMedia`.
 */
function useSystemThemeMode(): ResolvedThemeMode | undefined {
  const supportsMatchMedia =
    typeof window !== 'undefined' && Boolean(window.matchMedia)

  const [systemMode, setSystemMode] = useState<ResolvedThemeMode>(() =>
    supportsMatchMedia && window.matchMedia(DARK_MEDIA_QUERY).matches
      ? 'dark'
      : 'light',
  )

  useLayoutEffect(() => {
    if (!supportsMatchMedia) return

    const media = window.matchMedia(DARK_MEDIA_QUERY)
    const listener = (e: MediaQueryListEvent): void =>
      setSystemMode(e.matches ? 'dark' : 'light')

    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [supportsMatchMedia])

  return systemMode
}

export function ThemeProvider(props: ThemeProviderProps): React.JSX.Element {
  const [savedThemeMode, setSavedThemeMode] =
    useState<ThemeModeOption>(loadTheme)
  const [sourceColor, setSourceColor] = useState<string>(loadThemeColor)

  const systemThemeMode = useSystemThemeMode()

  const requestedMode = props.mode ?? savedThemeMode
  const mode: ResolvedThemeMode =
    requestedMode === 'dark' || requestedMode === 'light'
      ? requestedMode
      : ((systemThemeMode ??
          (prefersDark() ? 'dark' : 'light')) as ResolvedThemeMode)

  useApplyTheme(mode, sourceColor)

  // Deferred so a rapid burst of mode/color changes does not re-render the
  // whole subtree before the browser has painted the first one.
  const deferredColor = useDeferredValue(sourceColor)

  const value = useMemo<ThemeContextParams>(
    () => ({
      themeMode: requestedMode,
      setThemeMode: (newMode: ThemeModeOption): void => {
        setSavedThemeMode(newMode)
        saveThemeMode(newMode)
      },
      sourceColor: deferredColor,
      setSourceColor: (newColor: string): void => {
        setSourceColor(newColor)
        saveThemeColor(newColor)
      },
    }),
    [requestedMode, deferredColor],
  )

  return (
    <ThemeContext.Provider value={value}>
      {props.children}
    </ThemeContext.Provider>
  )
}

export default ThemeProvider

/** The mode after resolving `'system'` against `prefers-color-scheme`. */
export function useResolvedMode(): ResolvedThemeMode {
  const { themeMode } = useContext(ThemeContext)
  const systemMode = useSystemThemeMode()

  if (themeMode === 'dark' || themeMode === 'light') return themeMode
  return (systemMode ?? (prefersDark() ? 'dark' : 'light')) as ResolvedThemeMode
}

/** True when the app is rendering its dark palette. */
export function useIsDark(): boolean {
  return useResolvedMode() === 'dark'
}

/** The theme context (mode + accent colour) and its setters. */
export function useThemeContext(): ThemeContextParams {
  return useContext(ThemeContext)
}
