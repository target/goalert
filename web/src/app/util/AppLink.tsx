import React, { forwardRef } from 'react'

import { Link, LinkProps as WLinkProps, useLocation } from 'wouter'
import joinURL from './joinURL'

/*
 * MUI's `Link` was only providing the underline-on-hover colouring; a plain
 * anchor with Tailwind classes does the same job and keeps `AppLink`
 * dependency-free. Internal routes go through wouter's `Link` (client-side
 * navigation) and everything else is a real `href`.
 */
const LINK_CLASSES = 'text-brand underline hover:text-brand-strong'

/*
 * wouter's `LinkProps` is modelled on react-router's: `to`/`href` is a
 * discriminated union, every anchor attribute is only reachable behind
 * `asChild: false`, and `component` is accepted at runtime but not typed.
 * `AppLink` renders the anchor itself, so drop all of that and re-declare the
 * props as plain anchor props.
 */
type WLinkElementProps = Omit<
  WLinkProps,
  'to' | 'href' | 'component' | 'asChild' | 'onClick'
>

export interface AppLinkProps extends WLinkElementProps {
  to: string
  /** Opens the link in a new tab (sets `target`/`rel`); overrides `target`. */
  newTab?: boolean
  /** Appended to the default link colouring rather than replacing it. */
  className?: string
  target?: string
  rel?: string
  onClick?: React.MouseEventHandler<HTMLAnchorElement> // use explicit anchor elem

  /*
   * Declared so callers that pass `AppLink` as a `component=` (`to`,
   * `newTab`, `className`, …) type-check. They are ignored here: wouter's
   * `Link` only consumes `to` and `children`.
   */
  component?: React.ElementType
  asChild?: boolean
}

const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>((props, ref) => {
  const {
    to,
    newTab,
    className,
    onClick,
    target: targetProp,
    rel: relProp,
    children,
    ...rest
  } = props

  const [location] = useLocation()

  const external = /^(tel:|mailto:|blob:|https?:\/\/)/.test(to)

  // handle relative URLs
  let resolved = to
  if (!external && !to.startsWith('/')) {
    resolved = joinURL(location, to)
  }

  const classes = className ? `${LINK_CLASSES} ${className}` : LINK_CLASSES

  /*
   * Wouter computes `href` itself, but it also swallows the click for
   * client-side navigation, which is wrong for `tel:`/`mailto:`/external URLs
   * and for `target='_blank'`. Those get a plain anchor instead.
   */
  if (external || newTab) {
    const anchorProps: React.AnchorHTMLAttributes<HTMLAnchorElement> = {
      ...rest,
      href: resolved,
      target: newTab ? '_blank' : targetProp,
      rel: newTab ? 'noopener noreferrer' : relProp,
      onClick,
    }
    return (
      <a {...anchorProps} className={classes} ref={ref}>
        {children}
      </a>
    )
  }

  return (
    <Link
      to={resolved}
      className={classes}
      onClick={
        onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined
      }
      {...(rest as WLinkElementProps)}
      ref={ref}
    >
      {children}
    </Link>
  )
})

AppLink.displayName = 'AppLink'
export default AppLink

// forwardRef required to shut console up
export const AppLinkListItem = forwardRef<HTMLAnchorElement, AppLinkProps>(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  (props, _) => (
    <li>
      <AppLink {...props} />
    </li>
  ),
)
AppLinkListItem.displayName = 'AppLinkListItem'
