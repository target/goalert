import React from 'react'
import { cx } from '../ui'

export type ListHeaderProps = {
  className?: string

  children?: React.ReactNode

  // If true, the header will be hidden on mobile
  hideOnMobile?: boolean
  // If true, the header will have a bottom margin
  bottomMargin?: boolean
}

/**
 * Header for a list.
 *
 * Flexes with wrap so that a long title plus a row of controls reflows onto
 * multiple lines at narrow widths instead of overflowing the viewport.
 */
export default function ListHeader(props: ListHeaderProps): React.ReactNode {
  return (
    <div
      className={cx(
        'flex flex-wrap items-center gap-2',
        props.bottomMargin ? 'mb-2' : undefined,
        props.hideOnMobile && 'hidden sm:flex',
        props.className,
      )}
    >
      {props.children}
    </div>
  )
}
