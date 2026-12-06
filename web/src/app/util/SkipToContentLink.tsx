import React from 'react'

/*
 * "Skip to content" link. Visually hidden until focused, then it pops into the
 * top-left corner of the app bar.
 */
export function SkipToContentLink(): React.JSX.Element {
  return (
    <a
      className='absolute h-px w-px overflow-hidden rounded-md bg-surface
        px-0 text-ink no-underline [clip-path:inset(50%)] whitespace-nowrap
        focus-visible:h-auto focus-visible:p-3 focus-visible:w-auto
        focus-visible:[clip-path:none]'
      href='#content'
    >
      Skip to content
    </a>
  )
}
