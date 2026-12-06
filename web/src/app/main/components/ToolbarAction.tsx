import React from 'react'
import { Route, Switch, useLocation } from 'wouter'
import { routes } from '../AppRoutes'
import { ChevronLeft, Menu as MenuIcon } from '../../icons'

/*
 * The app bar's left-hand actions.
 *
 * - `nav-menu-icon`: opens the < md navigation drawer (CSS-hidden at >= md, so
 *   it needs no width hook).
 * - `nav-back-icon`: only on deeper routes, and only below `md`.
 */

interface ToolbarActionProps {
  showMobileSidebar: boolean
  openMobileSidebar: (arg: boolean) => void
}

function removeLastPartOfPath(path: string): string {
  const parts = path.split('/')
  parts.pop()
  return parts.join('/')
}

export default function ToolbarAction(
  props: ToolbarActionProps,
): React.JSX.Element {
  const [, navigate] = useLocation()

  const route = removeLastPartOfPath(window.location.pathname)
  const deepRoute = Object.keys(routes).some(
    (path) => path.split('/').length > 3,
  )

  return (
    <Switch>
      {deepRoute &&
        Object.keys(routes)
          .filter((path) => path.split('/').length > 3)
          .map((path, idx) => (
            <Route key={idx} path={path}>
              <button
                aria-label='Back a Page'
                className='ga-icon-btn md:hidden'
                data-cy='nav-back-icon'
                onClick={() => navigate(route)}
                type='button'
              >
                <ChevronLeft />
              </button>
            </Route>
          ))}
      <Route>
        <button
          aria-expanded={props.showMobileSidebar}
          aria-label='Open Navigation Menu'
          className='ga-icon-btn md:hidden'
          data-cy='nav-menu-icon'
          onClick={() => props.openMobileSidebar(true)}
          type='button'
        >
          <MenuIcon />
        </button>
      </Route>
    </Switch>
  )
}
