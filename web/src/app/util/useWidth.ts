/**
 * Re-export shim: the implementation moved to `app/ui/useWidth.ts` so it no
 * longer depends on MUI's theme. Existing imports keep working unchanged.
 */
export { useIsWidthDown, useIsWidthUp } from '../ui/useWidth'
