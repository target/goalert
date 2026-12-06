import React from 'react'
import { useLocation } from 'wouter'
import { OpenInNew } from '../icons'
import AppLink from '../util/AppLink'

/*
 * Side-bar navigation links.
 *
 * `NavBarLink` is the top-level item; `NavBarSubLink`s are its collapsible
 * sub-menu. Active state is a prefix match on the current path, and the
 * sub-menu opens whenever the parent (or any of its children) is active.
 */

export type NavBarSubLinkProps = {
  to: string
  title: string
  newTab?: boolean
}

const subLinkClass = (active: boolean): string =>
  [
    'flex min-h-11 items-center gap-2 rounded-md py-2 pr-3 pl-11',
    'text-sm no-underline transition-colors',
    active
      ? 'font-semibold text-brand'
      : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
  ].join(' ')

export function NavBarSubLink(props: NavBarSubLinkProps): React.JSX.Element {
  const { to, title, newTab } = props
  const [path] = useLocation()
  const active = path.startsWith(to)

  return (
    <AppLink className={subLinkClass(active)} to={to} newTab={newTab}>
      <span className='min-w-0 flex-1 truncate'>{title}</span>
      {newTab && <OpenInNew className='h-3.5 w-3.5' />}
    </AppLink>
  )
}

export type NavBarLinkProps = {
  icon: React.JSX.Element
  title: string
  to: string
  children?: React.ReactNode[] | React.ReactNode
}

const linkClass = (active: boolean, hasChildren: boolean): string =>
  [
    'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left',
    'text-sm font-medium no-underline transition-colors',
    active || hasChildren
      ? 'bg-brand-soft text-brand'
      : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
  ].join(' ')

const chevronClass = (open: boolean): string =>
  [
    'h-5 w-5 shrink-0 transition-transform',
    open ? 'rotate-0' : '-rotate-90',
  ].join(' ')

function Chevron({
  className,
}: {
  className: string
  open: boolean
}): React.JSX.Element {
  return (
    <svg
      aria-hidden
      className={className}
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      viewBox='0 0 24 24'
    >
      <path d='m6 9 6 6 6-6' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export default function NavBarLink(props: NavBarLinkProps): React.JSX.Element {
  const { icon, title, to, children } = props
  const [path] = useLocation()
  const isRoute = path.startsWith(to)
  const hasChildren = Boolean(children)

  return (
    <React.Fragment>
      <AppLink to={to} className={linkClass(isRoute, hasChildren)}>
        <span aria-hidden className='flex h-5 w-5 shrink-0 items-center'>
          {icon}
        </span>
        <span className='min-w-0 flex-1 truncate'>{title}</span>
        {hasChildren && (
          <Chevron className={chevronClass(isRoute)} open={isRoute} />
        )}
      </AppLink>

      {/* Sub-menu: rendered only while the parent route is active. */}
      {hasChildren && isRoute && (
        <ul className='mt-1 mb-1 flex flex-col gap-0.5'>{children}</ul>
      )}
    </React.Fragment>
  )
}
