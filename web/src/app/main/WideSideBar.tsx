import React, { ReactNode } from 'react'

/*
 * The permanent (>= md) side bar.
 *
 * A plain fixed panel: the MUI Drawer + makeStyles version only existed to get
 * a transition on the width, which Tailwind handles for us.
 */

/**
 * Width of the side bar, as a Tailwind-compatible value.
 * `md:w-54` / `md:pl-54` (216px) are the utilities that use it; `App.tsx`
 * pads `<main>` with the same value.
 */
export const drawerWidth = '13.5rem'

export const SIDEBAR_WIDTH_CLASS = 'md:w-54'
export const MAIN_PADDING_CLASS = 'md:pl-54'

interface WideSideBarProps {
  children: ReactNode
}

export default function WideSideBar(
  props: WideSideBarProps,
): React.JSX.Element {
  return (
    <aside
      aria-label='Main navigation'
      className={
        'scrollbar-thin fixed inset-y-0 left-0 z-40 hidden w-54 ' +
        'flex-col overflow-y-auto border-r border-line bg-surface ' +
        'md:flex'
      }
    >
      {props.children}
    </aside>
  )
}
