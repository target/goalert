import React, { useMemo } from 'react'
import { ChevronRight } from '../../icons'
import { useLocation } from 'wouter'
import BreadCrumb from './BreadCrumb'

/*
 * The breadcrumb trail in the app bar.
 *
 * Below `md` only the last two crumbs are shown (MUI's Breadcrumbs did this
 * with `maxItems`); the full trail is always in the DOM for the tests, the
 * older crumbs are just hidden with CSS.
 */
export default function ToolbarPageTitle(): React.JSX.Element {
  const [path] = useLocation()
  const parts = useMemo(() => path.split('/').slice(1), [path])

  return (
    <nav
      aria-label='Breadcrumb'
      className='flex min-w-0 flex-1 items-center overflow-hidden'
    >
      <ol className='flex min-w-0 items-center gap-0.5 overflow-hidden p-0'>
        {parts.map((part, idx) => {
          const isLast = idx === parts.length - 1
          const isPenultimate = idx === parts.length - 2

          return (
            <li
              className={
                'flex min-w-0 items-center' +
                (isLast || isPenultimate ? '' : ' hidden md:flex')
              }
              key={part + idx}
            >
              {!isLast && (
                <ChevronRight
                  aria-hidden
                  className='h-4 w-4 shrink-0 text-ink-faint'
                />
              )}
              <BreadCrumb
                crumb={part}
                index={idx}
                link={path
                  .split('/')
                  .slice(0, idx + 2)
                  .join('/')}
                urlParts={parts}
              />
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
