import { ThemeContext, ThemeMode } from './themeConfig'
import { useContext, useEffect, useState } from 'react'

/*
 * GoAlert's own hook: the mode the app is *actually* rendering, i.e.
 * `'system'` resolved against `prefers-color-scheme`.
 *
 * Lives on top of the theme context rather than MUI's theme, so it keeps
 * working now that MUI's ThemeProvider is gone.
 */
export function useTheme(): ThemeMode {
  const { themeMode } = useContext(ThemeContext)

  const [systemThemeMode, setSystemThemeMode] = useState<
    'dark' | 'light' | undefined
  >(
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : undefined,
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = (e: MediaQueryListEvent): void => {
      setSystemThemeMode(e.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', listener)

    return () => media.removeEventListener('change', listener)
  }, [])

  if (themeMode === 'dark' || themeMode === 'light') return themeMode
  return systemThemeMode ?? 'light'
}
