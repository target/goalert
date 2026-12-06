import React, { Suspense, useLayoutEffect, useState } from 'react'
import ToolbarPageTitle from './components/ToolbarPageTitle'
import ToolbarAction from './components/ToolbarAction'
import ErrorBoundary from './ErrorBoundary'
import { PageActionContainer, PageActionProvider } from '../util/PageActions'
import LazyWideSideBar from './LazyWideSideBar'
import LazyNewUserSetup from './LazyNewUserSetup'
import { SkipToContentLink } from '../util/SkipToContentLink'
import { SearchContainer, SearchProvider } from '../util/AppBarSearchContainer'
import MobileSideBar from './MobileSideBar'
import UserSettingsPopover from './components/UserSettingsPopover'
import AppRoutes from './AppRoutes'
import { useURLKey } from '../actions'
import NavBar from './NavBar'
import { useExpFlag } from '../util/useExpFlag'
import { useIsWidthDown } from '../util/useWidth'
import { NotificationProvider } from './SnackbarNotification'
import Spinner from '../loading/components/Spinner'

/*
 * The app shell.
 *
 * Mobile-first: a sticky top bar plus an overlay drawer below `md`, and a
 * permanent side bar at `md` and up (with `<main>` padded to match). The
 * `md:` variants do the switching; `useIsWidthDown` is only used for the
 * `data-cy-format` attribute that the tests read.
 */
export default function App(): React.JSX.Element {
  const [showMobile, setShowMobile] = useState(false)
  const isMobile = useIsWidthDown('md')
  const urlKey = useURLKey()
  const hasExampleFlag = useExpFlag('example')

  // Navigate to a new page and the drawer is out of the way.
  useLayoutEffect(() => {
    setShowMobile(false)
  }, [urlKey])

  return (
    <div className='relative flex h-full flex-grow bg-canvas' id='app-root'>
      <PageActionProvider>
        <SearchProvider>
          <NotificationProvider>
            <header
              className='sticky top-0 z-30 flex min-h-14 w-full items-center gap-1 border-b border-line bg-surface px-1 sm:px-2'
              data-cy='app-bar'
              data-cy-format={isMobile ? 'mobile' : 'wide'}
            >
              <SkipToContentLink />

              <ToolbarAction
                openMobileSidebar={() => setShowMobile(true)}
                showMobileSidebar={showMobile}
              />

              <Suspense>
                <ToolbarPageTitle />
              </Suspense>

              <div className='min-w-0 flex-1' />

              <PageActionContainer />
              <SearchContainer />
              <UserSettingsPopover />
            </header>

            {/* Permanent sidebar at >= md. */}
            <LazyWideSideBar>
              <NavBar />
            </LazyWideSideBar>

            {/* Overlay drawer below md. */}
            <MobileSideBar
              onClose={() => setShowMobile(false)}
              open={showMobile}
            />

            <main
              className='min-w-0 flex-1 overflow-y-auto md:pl-54'
              data-exp-flag-example={String(hasExampleFlag)}
              id='content'
            >
              <ErrorBoundary>
                <Suspense fallback={<Spinner />}>
                  <LazyNewUserSetup />
                  <div className='relative mx-auto w-full max-w-3xl px-4 py-4 sm:px-6'>
                    <AppRoutes />
                  </div>
                </Suspense>
              </ErrorBoundary>
            </main>
          </NotificationProvider>
        </SearchProvider>
      </PageActionProvider>
    </div>
  )
}
