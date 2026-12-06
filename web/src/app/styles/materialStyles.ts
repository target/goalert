/*
 * Shared class strings.
 *
 * Was `makeStyles`-shaped — a function of the MUI theme returning object keys
 * of inline styles — and is now a plain record of Tailwind class strings. The
 * argument is kept (and structurally typed rather than as MUI's `Theme`) so a
 * migrated call site can keep passing a theme through; it is ignored, which
 * is what keeps this module free of any MUI import.
 */
export type SharedTheme = Record<string, unknown>

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const styles = (_theme?: SharedTheme): Record<string, string> => ({
  // used on details pages on desktop
  card: 'w-3/4',

  // used on details pages on mobile
  cardFull: 'w-full',

  // used on details pages that contain cards (grid items or divs)
  cardContainer: 'flex flex-col items-center',

  // Used to reduce padding between header and content
  cardHeader: 'pb-0 m-0',

  block: 'inline-block',

  defaultFlex: 'flex-[0_1_auto]',

  // align reset and done buttons to the right in grid item
  filterActions: 'flex justify-end',

  // used to act as a container for the page to center children components
  fullWidthDiv: 'flex w-full justify-center',

  hidden: 'invisible',

  overflowVisible: 'overflow-visible',

  tableCell: 'whitespace-normal break-words p-2',

  paper: 'p-2',

  tableCardContent: 'p-0',

  error: 'text-err',

  selectedOption: 'bg-black/10 dark:bg-white/10',

  dialogWidth: 'min-w-[33vw]',

  vertCenterAlign: 'm-auto ml-0',

  grow: 'flex-grow',

  // used for Link components
  nav: 'block my-2 rounded-lg px-3 py-2 text-sm text-ink-soft no-underline hover:bg-surface-2 hover:text-ink',

  navSelected:
    'block my-2 rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand no-underline',

  // parent container must have position: relative
  topRightActions: 'absolute top-[0.7em] right-[0.7em]',

  // use on grid items except the last one per page
  mobileGridSpacing: 'mb-4',

  srOnly:
    'absolute h-px w-px overflow-hidden [clip-path:inset(50%)] whitespace-nowrap',
})

export default styles
