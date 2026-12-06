import {
  Breakpoint,
  mediaQueryDown,
  mediaQueryUp,
  useMediaQuery,
} from './useMediaQuery'

/**
 * Tailwind replacements for MUI's `useIsWidthUp`/`useIsWidthDown`.
 *
 * Same signatures and semantics the existing call sites rely on:
 * `up('md')` is true at >=768px, `down('md')` is true below 768px.
 */
export function useIsWidthUp(breakpoint: Breakpoint): boolean {
  return useMediaQuery(mediaQueryUp(breakpoint))
}

export function useIsWidthDown(breakpoint: Breakpoint): boolean {
  return useMediaQuery(mediaQueryDown(breakpoint))
}
