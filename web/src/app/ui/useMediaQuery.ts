import { useEffect, useState } from 'react'

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * Breakpoint edges in pixels, matching Tailwind's defaults.
 *
 * A breakpoint `X` means "the viewport is at least X wide".
 */
export const BREAKPOINTS: Record<Breakpoint, number> = {
  xs: 0,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
}

/** Breakpoints, ascending. */
export const BREAKPOINT_ORDER: Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl']

export function mediaQueryUp(bp: Breakpoint): string {
  return `(min-width: ${BREAKPOINTS[bp]}px)`
}

/**
 * MUI's `down` semantics: everything *below* the breakpoint's minimum.
 *
 * `useIsWidthDown('md')` is true for viewports narrower than `md` (768px).
 */
export function mediaQueryDown(bp: Breakpoint): string {
  return `(max-width: ${BREAKPOINTS[bp] - 0.02}px)`
}

function hasMatchMedia(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  )
}

/**
 * Tracks a CSS media query, re-rendering whenever the result changes.
 *
 * SSR-safe: returns `false` when there is no `window`, then settles on the
 * real value from the effect.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    hasMatchMedia() ? window.matchMedia(query).matches : false,
  )

  useEffect((): void | (() => void) => {
    if (!hasMatchMedia()) return

    const mql = window.matchMedia(query)
    const update = (): void => setMatches(mql.matches)
    update()

    mql.addEventListener('change', update)
    return (): void => {
      mql.removeEventListener('change', update)
    }
  }, [query])

  return matches
}

/** The largest breakpoint the current viewport satisfies. */
export function useBreakpoint(): Breakpoint {
  // A handful of listeners is cheap here, and this keeps the hook order
  // static (rules-of-hooks) instead of looping over BREAKPOINT_ORDER.
  const sm = useMediaQuery(mediaQueryUp('sm'))
  const md = useMediaQuery(mediaQueryUp('md'))
  const lg = useMediaQuery(mediaQueryUp('lg'))
  const xl = useMediaQuery(mediaQueryUp('xl'))

  if (xl) return 'xl'
  if (lg) return 'lg'
  if (md) return 'md'
  if (sm) return 'sm'
  return 'xs'
}

/** True below the `md` breakpoint (phones and small tablets). */
export function useIsMobile(): boolean {
  return !useMediaQuery(mediaQueryUp('md'))
}
