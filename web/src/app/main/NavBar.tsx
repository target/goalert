import React from 'react'
import {
  Build,
  DeveloperBoard,
  Group,
  Layers,
  Notifications,
  RotateRight,
  Today,
  VpnKey,
  WizardHat,
} from '../icons'
import { applicationName } from '../env'
import RequireConfig from '../util/RequireConfig'
import { useIsDark } from '../theme/themeConfig'
import NavBarLink, { NavBarSubLink } from './NavBarLink'

import logoImgSrc from '../public/logos/lightmode_logo.svg'
import darkModeLogoImgSrc from '../public/logos/darkmode_logo.svg'

/*
 * Side bar contents. Rendered both by the permanent sidebar (>= md) and by the
 * mobile overlay drawer.
 */

export default function NavBar(): React.JSX.Element {
  const isDark = useIsDark()

  const logo = isDark ? (
    <img src={darkModeLogoImgSrc} height={44} alt='GoAlert' />
  ) : (
    <img src={logoImgSrc} height={44} alt='GoAlert' />
  )

  return (
    <React.Fragment>
      <div className='flex items-center gap-2 px-3 py-3'>
        <a
          aria-hidden
          href='/'
          className='flex h-11 w-11 shrink-0 items-center'
        >
          {logo}
        </a>
        <span className='truncate text-lg font-bold'>
          <b>{applicationName}</b>
        </span>
      </div>

      <div className='ga-divider' />

      <nav className='p-2'>
        <ul
          className='flex list-none flex-col gap-1 p-0'
          data-cy='nav-list'
          role='navigation'
        >
          <NavBarLink to='/alerts' title='Alerts' icon={<Notifications />} />
          <NavBarLink
            to='/rotations'
            title='Rotations'
            icon={<RotateRight />}
          />
          <NavBarLink to='/schedules' title='Schedules' icon={<Today />} />
          <NavBarLink
            to='/escalation-policies'
            title='Escalation Policies'
            icon={<Layers />}
          />
          <NavBarLink to='/services' title='Services' icon={<VpnKey />} />
          <NavBarLink to='/users' title='Users' icon={<Group />} />

          <RequireConfig isAdmin>
            <NavBarLink to='/admin' title='Admin' icon={<Build />}>
              <NavBarSubLink to='/admin/config' title='Config' />
              <NavBarSubLink to='/admin/maintenance' title='Maintenance' />
              <NavBarSubLink to='/admin/limits' title='System Limits' />
              <NavBarSubLink to='/admin/message-logs' title='Message Logs' />
              <NavBarSubLink to='/admin/api-keys' title='API Keys' />
            </NavBarLink>
          </RequireConfig>

          <NavBarLink to='/wizard' title='Wizard' icon={<WizardHat />} />

          {process.env.NODE_ENV !== 'production' && (
            <NavBarLink to='/dev' title='Dev' icon={<DeveloperBoard />} />
          )}
        </ul>
      </nav>
    </React.Fragment>
  )
}
