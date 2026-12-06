/**
 * Shared helpers for the Tailwind component library.
 *
 * The Tailwind build extracts class names by splitting every source file on
 * characters that cannot appear in a class name, so *every* class we might
 * emit has to appear as a literal somewhere in `web/src/app/ui`. The lookup
 * tables below are that guarantee: they are read at runtime but never built
 * by string concatenation.
 */
import classnames from 'classnames'

export function cx(
  ...args: Array<string | undefined | null | false | Record<string, boolean>>
): string {
  return classnames(args as never)
}

/**
 * `Button`, `IconButton`, `Chip`, `Alert`, … all accept this color vocabulary.
 * `'inherit'`/`'initial'` only make sense for Typography and are handled
 * separately.
 */
export type Color =
  | 'primary'
  | 'secondary'
  | 'default'
  | 'error'
  | 'info'
  | 'success'
  | 'warning'

export type Severity = 'error' | 'warning' | 'info' | 'success'

/** Spacing scale: 0-10, matching Tailwind's `0.5`-per-step numbering. */
export type Spacing = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

export const JUSTIFY = {
  start: 'justify-start',
  end: 'justify-end',
  center: 'justify-center',
  between: 'justify-between',
  around: 'justify-around',
  evenly: 'justify-evenly',
} as const

export const ALIGN_ITEMS = {
  start: 'items-start',
  end: 'items-end',
  center: 'items-center',
  baseline: 'items-baseline',
  stretch: 'items-stretch',
} as const

export const FLEX_DIRECTION = {
  row: 'flex-row',
  'row-reverse': 'flex-row-reverse',
  column: 'flex-col',
  'column-reverse': 'flex-col-reverse',
} as const

export const FLEX_WRAP = {
  nowrap: 'flex-nowrap',
  wrap: 'flex-wrap',
  'wrap-reverse': 'flex-wrap-reverse',
} as const

/**
 * Gutter classes per MUI spacing step: container `-mx-N` paired with the
 * item's `px-N`. All of them are literals so the scanner finds them.
 */
export const SPACING_CLASSES: Record<Spacing, string> = {
  0: '-mx-0 px-0',
  1: '-mx-1 px-1',
  2: '-mx-2 px-2',
  3: '-mx-3 px-3',
  4: '-mx-4 px-4',
  5: '-mx-5 px-5',
  6: '-mx-6 px-6',
  7: '-mx-7 px-7',
  8: '-mx-8 px-8',
  9: '-mx-9 px-9',
  10: '-mx-10 px-10',
}

/**
 * The 12 MUI column spans at every breakpoint.
 *
 * `12/12` deliberately collapses onto `w-full` (rather than `w-12/12`) so
 * that `xs={12}` — by far the most common span in the app — is full width at
 * *every* breakpoint, including ones it is not written for.
 */
export const COLS: Record<string, string> = {
  '1': 'w-1/12',
  '2': 'w-2/12',
  '3': 'w-3/12',
  '4': 'w-4/12',
  '5': 'w-5/12',
  '6': 'w-6/12',
  '7': 'w-7/12',
  '8': 'w-8/12',
  '9': 'w-9/12',
  '10': 'w-10/12',
  '11': 'w-11/12',
  '12': 'w-full',
  // Breakpoint-prefixed variants; the `12`s collapse onto w-full for the
  // same reason as the unprefixed entry above.
  'sm:1': 'sm:w-1/12',
  'sm:2': 'sm:w-2/12',
  'sm:3': 'sm:w-3/12',
  'sm:4': 'sm:w-4/12',
  'sm:5': 'sm:w-5/12',
  'sm:6': 'sm:w-6/12',
  'sm:7': 'sm:w-7/12',
  'sm:8': 'sm:w-8/12',
  'sm:9': 'sm:w-9/12',
  'sm:10': 'sm:w-10/12',
  'sm:11': 'sm:w-11/12',
  'sm:12': 'sm:w-full',
  'md:1': 'md:w-1/12',
  'md:2': 'md:w-2/12',
  'md:3': 'md:w-3/12',
  'md:4': 'md:w-4/12',
  'md:5': 'md:w-5/12',
  'md:6': 'md:w-6/12',
  'md:7': 'md:w-7/12',
  'md:8': 'md:w-8/12',
  'md:9': 'md:w-9/12',
  'md:10': 'md:w-10/12',
  'md:11': 'md:w-11/12',
  'md:12': 'md:w-full',
  'lg:1': 'lg:w-1/12',
  'lg:2': 'lg:w-2/12',
  'lg:3': 'lg:w-3/12',
  'lg:4': 'lg:w-4/12',
  'lg:5': 'lg:w-5/12',
  'lg:6': 'lg:w-6/12',
  'lg:7': 'lg:w-7/12',
  'lg:8': 'lg:w-8/12',
  'lg:9': 'lg:w-9/12',
  'lg:10': 'lg:w-10/12',
  'lg:11': 'lg:w-11/12',
  'lg:12': 'lg:w-full',
  'xl:1': 'xl:w-1/12',
  'xl:2': 'xl:w-2/12',
  'xl:3': 'xl:w-3/12',
  'xl:4': 'xl:w-4/12',
  'xl:5': 'xl:w-5/12',
  'xl:6': 'xl:w-6/12',
  'xl:7': 'xl:w-7/12',
  'xl:8': 'xl:w-8/12',
  'xl:9': 'xl:w-9/12',
  'xl:10': 'xl:w-10/12',
  'xl:11': 'xl:w-11/12',
  'xl:12': 'xl:w-full',
}

/**
 * Spacing values `Box` understands.
 *
 * `10.5` (42px) is included because the app's drawer is 240px wide.
 */
export type SpacingValue =
  | 0
  | 0.5
  | 1
  | 1.5
  | 2
  | 2.5
  | 3
  | 3.5
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 10.5
  | 11
  | 12
  | 14
  | 16
  | 20
  | 24
  | 28
  | 32

/**
 * Tables are keyed by the numeric value as a string (`'0.5'`, `'10.5'`) and
 * hold the real class name, so `lookup()` is a total function and every
 * emitted class appears as a literal for the Tailwind scanner.
 */
export const PADDING_CLASSES: Record<string, string> = {
  0: 'p-0',
  '0.5': 'p-0.5',
  1: 'p-1',
  '1.5': 'p-1.5',
  2: 'p-2',
  '2.5': 'p-2.5',
  3: 'p-3',
  '3.5': 'p-3.5',
  4: 'p-4',
  5: 'p-5',
  6: 'p-6',
  7: 'p-7',
  8: 'p-8',
  9: 'p-9',
  10: 'p-10',
  '10.5': 'p-10.5',
  11: 'p-11',
  12: 'p-12',
  14: 'p-14',
  16: 'p-16',
  20: 'p-20',
  24: 'p-24',
  28: 'p-28',
  32: 'p-32',
}

export const MARGIN_CLASSES: Record<string, string> = {
  0: 'm-0',
  '0.5': 'm-0.5',
  1: 'm-1',
  '1.5': 'm-1.5',
  2: 'm-2',
  '2.5': 'm-2.5',
  3: 'm-3',
  '3.5': 'm-3.5',
  4: 'm-4',
  5: 'm-5',
  6: 'm-6',
  7: 'm-7',
  8: 'm-8',
  9: 'm-9',
  10: 'm-10',
  '10.5': 'm-10.5',
  11: 'm-11',
  12: 'm-12',
  14: 'm-14',
  16: 'm-16',
  20: 'm-20',
  24: 'm-24',
  28: 'm-28',
  32: 'm-32',
  auto: 'm-auto',
}

export const GAP_BOX_CLASSES: Record<string, string> = {
  0: 'gap-0',
  '0.5': 'gap-0.5',
  1: 'gap-1',
  '1.5': 'gap-1.5',
  2: 'gap-2',
  '2.5': 'gap-2.5',
  3: 'gap-3',
  '3.5': 'gap-3.5',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  7: 'gap-7',
  8: 'gap-8',
  9: 'gap-9',
  10: 'gap-10',
  '10.5': 'gap-10.5',
  11: 'gap-11',
  12: 'gap-12',
}

/**
 * Margins, as literals.
 *
 * The wizard's form fields are indented past their step marker with
 * `ml-2.5` (MUI used `marginLeft: '2.5em'`), and `MARGIN_CLASSES` above cannot
 * supply that without concatenation.
 */
export const MARGIN_LEFT_CLASSES: Record<string, string> = {
  '0.5': 'ml-0.5',
  '1': 'ml-1',
  '1.5': 'ml-1.5',
  '2': 'ml-2',
  '2.5': 'ml-2.5',
  '3': 'ml-3',
  '4': 'ml-4',
  '5': 'ml-5',
  '6': 'ml-6',
  auto: 'ml-auto',
  14: 'gap-14',
  16: 'gap-16',
}

export const DISPLAY_CLASSES: Record<string, string> = {
  block: 'block',
  flex: 'flex',
  'inline-flex': 'inline-flex',
  inline: 'inline',
  grid: 'grid',
  hidden: 'hidden',
}

/** Look up a spacing-driven class, falling back to nothing. */
export function lookup(
  table: Record<string, string>,
  value: SpacingValue | number | undefined,
): string {
  if (value === undefined || value === null) return ''
  return table[String(value)] ?? ''
}
