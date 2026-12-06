import React from 'react'
import {
  ALIGN_ITEMS,
  COLS,
  FLEX_DIRECTION,
  FLEX_WRAP,
  JUSTIFY,
  SPACING_CLASSES,
  cx,
} from './util'

export type GridBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
export type GridSpacing = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
export type GridBreakpointValue = true | number | string

export interface GridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Renders the flex parent rather than a column. */
  container?: boolean
  /** Explicit item marker; accepted for parity, the class is derived anyway. */
  item?: boolean
  xs?: GridBreakpointValue
  sm?: GridBreakpointValue
  md?: GridBreakpointValue
  lg?: GridBreakpointValue
  xl?: GridBreakpointValue
  /** MUI spacing steps. `{ xs: 2 }` is accepted for parity. */
  spacing?: GridSpacing | { xs?: GridSpacing }
  direction?: keyof typeof FLEX_DIRECTION
  wrap?: keyof typeof FLEX_WRAP
  justifyContent?: keyof typeof JUSTIFY
  alignItems?: keyof typeof ALIGN_ITEMS
  zeroMinWidth?: boolean
}

/** Item padding matching the positive half of `SPACING_CLASSES`. */
const PAD: Record<number, string> = {
  0: 'px-2',
  1: 'px-1',
  2: 'px-2',
  3: 'px-3',
  4: 'px-4',
  5: 'px-5',
  6: 'px-6',
  7: 'px-7',
  8: 'px-8',
  9: 'px-9',
  10: 'px-10',
}

function spacingSteps(spacing: GridProps['spacing']): GridSpacing | undefined {
  if (spacing === undefined) return undefined
  if (typeof spacing === 'number') return spacing
  return spacing.xs
}

/**
 * MUI's 12-column grid.
 *
 * `xs={6}`, `xs={12} md={6}` and a bare `xs={12}` all work. The emitted
 * classes come from the static `COLS`/`SPACING_CLASSES` tables in `util.ts`,
 * so every combination the Tailwind scanner needs is a literal in the source
 * rather than something built by concatenation.
 */
export default function Grid(props: GridProps): React.ReactElement {
  const {
    container,
    item,
    xs,
    sm,
    md,
    lg,
    xl,
    spacing,
    direction,
    wrap,
    justifyContent,
    alignItems,
    zeroMinWidth,
    className,
    children,
    ...rest
  } = props

  if (container) {
    const steps = spacingSteps(spacing) ?? 0
    const gutter = SPACING_CLASSES[steps]

    return (
      <div
        {...rest}
        className={cx(
          'flex',
          wrap ? FLEX_WRAP[wrap] : 'flex-wrap',
          direction ? FLEX_DIRECTION[direction] : undefined,
          gutter,
          justifyContent ? JUSTIFY[justifyContent] : undefined,
          alignItems ? ALIGN_ITEMS[alignItems] : undefined,
          className,
        )}
      >
        {children}
      </div>
    )
  }

  // An item is anything with a column span or an explicit `item` marker;
  // deriving it keeps `<Grid item />` and `<Grid xs={12} />` equivalent.
  const isItem = Boolean(
    item ||
      xs !== undefined ||
      sm !== undefined ||
      md !== undefined ||
      lg !== undefined ||
      xl !== undefined,
  )

  const classes: string[] = isItem
    ? [
        'box-border',
        'shrink-0',
        'grow-0',
        'max-w-full',
        zeroMinWidth ? 'min-w-0' : 'basis-full',
      ]
    : []

  if (isItem) {
    // `xs` with no breakpoint key is the base span.
    if (xs !== undefined && xs !== true) classes.push(COLS[String(xs)] ?? '')
    if (sm !== undefined && sm !== true)
      classes.push(COLS[`sm:${String(sm)}`] ?? '')
    if (md !== undefined && md !== true)
      classes.push(COLS[`md:${String(md)}`] ?? '')
    if (lg !== undefined && lg !== true)
      classes.push(COLS[`lg:${String(lg)}`] ?? '')
    if (xl !== undefined && xl !== true)
      classes.push(COLS[`xl:${String(xl)}`] ?? '')

    // Match the container's gutter; MUI's default `spacing={0}` still
    // reserves 8px of padding, which is what `PAD[0]` does.
    const steps = spacingSteps(spacing)
    classes.push(PAD[steps ?? 0])
  }

  return (
    <div
      {...rest}
      className={cx(
        ...classes,
        direction ? FLEX_DIRECTION[direction] : undefined,
        className,
      )}
    >
      {children}
    </div>
  )
}
