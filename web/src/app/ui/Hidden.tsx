import React from 'react'
import { cx } from './util'

export type HiddenBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface HiddenProps extends React.HTMLAttributes<HTMLDivElement> {
  xsUp?: boolean
  xsDown?: boolean
  smUp?: boolean
  smDown?: boolean
  mdUp?: boolean
  mdDown?: boolean
  lgUp?: boolean
  lgDown?: boolean
  xlUp?: boolean
  xlDown?: boolean
  /** Accepted for MUI parity; ignored. */
  implementation?: 'js' | 'css'
}

/**
 * Every class this component can emit, written out in full so both branches
 * of every breakpoint exist in the compiled CSS.
 *
 * `XDown` hides at *and below* X; `XUp` hides at X and above.
 */
const HIDE: Record<string, string> = {
  xsUp: 'hidden',
  xsDown: 'hidden',
  smUp: 'sm:hidden',
  smDown: 'sm:hidden',
  mdUp: 'md:hidden',
  mdDown: 'md:hidden',
  lgUp: 'lg:hidden',
  lgDown: 'lg:hidden',
  xlUp: 'xl:hidden',
  xlDown: 'xl:hidden',
}

const SHOW: Record<string, string> = {
  xsUp: 'block',
  xsDown: 'block',
  smUp: 'sm:block',
  smDown: 'sm:block',
  mdUp: 'md:block',
  mdDown: 'md:block',
  lgUp: 'lg:block',
  lgDown: 'lg:block',
  xlUp: 'xl:block',
  xlDown: 'xl:block',
}

const BREAKPOINTS: HiddenBreakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl']

/**
 * MUI lets `mdUp` and `mdDown` both be true, in which case `md` itself is
 * hidden by both and nothing renders. Keep the narrower intent: `Up` owns
 * the breakpoint, `Down` stops just below it.
 */
function resolve(props: HiddenProps): { hide: string[]; show: string[] } {
  const hide: string[] = []
  const show: string[] = []
  const active: HiddenBreakpoint[] = []

  for (const bp of BREAKPOINTS) {
    const upKey = `${bp}Up` as const
    const downKey = `${bp}Down` as const

    if (props[upKey] === true) {
      hide.push(HIDE[upKey])
      active.push(bp)
    }
    if (props[downKey] === true) {
      hide.push(HIDE[downKey])
      active.push(bp)
    }
  }

  // With exactly one breakpoint active the complement is unambiguous, so
  // re-show it; with several, the ranges tile the viewport on their own.
  if (active.length === 1) {
    const bp = active[0]
    const upKey = `${bp}Up` as const
    const downKey = `${bp}Down` as const
    show.push(SHOW[upKey])
    show.push(SHOW[downKey])
  }

  return { hide, show }
}

/** Hides its children in the given breakpoint ranges. */
export default function Hidden(props: HiddenProps): React.ReactElement {
  const {
    implementation: _implementation,
    className,
    children,
    ...rest
  } = props

  const { hide, show } = resolve(props)

  return (
    <div {...rest} className={cx(...hide, ...show, className)}>
      {children}
    </div>
  )
}
