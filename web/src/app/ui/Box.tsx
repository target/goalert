import React from 'react'
import {
  ALIGN_ITEMS,
  DISPLAY_CLASSES,
  JUSTIFY,
  cx,
  lookup,
  GAP_BOX_CLASSES,
  MARGIN_CLASSES,
  PADDING_CLASSES,
} from './util'

export interface BoxProps extends React.HTMLAttributes<HTMLElement> {
  component?: React.ElementType
  display?: keyof typeof DISPLAY_CLASSES
  p?: number
  px?: number
  py?: number
  m?: number
  mx?: number
  my?: number
  gap?: number
  w?: number | 'auto' | 'full' | 'screen' | 'fit'
  h?: number | 'auto' | 'full' | 'screen' | 'fit'
  alignItems?: keyof typeof ALIGN_ITEMS
  justifyContent?: keyof typeof JUSTIFY
}

/**
 * Axis-specific spacing utilities. Written out in full so every class the
 * component can emit appears as a literal for the Tailwind scanner.
 */
const PX: Record<number, string> = {
  0: 'px-0',
  1: 'px-1',
  2: 'px-2',
  3: 'px-3',
  4: 'px-4',
  5: 'px-5',
  6: 'px-6',
  7: 'px-7',
  8: 'px-8',
  9: 'px-9',
  10: 'px-10',
}

const PY: Record<number, string> = {
  0: 'py-0',
  1: 'py-1',
  2: 'py-2',
  3: 'py-3',
  4: 'py-4',
  5: 'py-5',
  6: 'py-6',
  7: 'py-7',
  8: 'py-8',
  9: 'py-9',
  10: 'py-10',
}

const MX: Record<number | 'auto', string> = {
  0: 'mx-0',
  1: 'mx-1',
  2: 'mx-2',
  3: 'mx-3',
  4: 'mx-4',
  5: 'mx-5',
  6: 'mx-6',
  7: 'mx-7',
  8: 'mx-8',
  9: 'mx-9',
  10: 'mx-10',
  auto: 'mx-auto',
}

const MY: Record<number, string> = {
  0: 'my-0',
  1: 'my-1',
  2: 'my-2',
  3: 'my-3',
  4: 'my-4',
  5: 'my-5',
  6: 'my-6',
  7: 'my-7',
  8: 'my-8',
  9: 'my-9',
  10: 'my-10',
}

/** `w-full` / `w-auto` / `w-screen` / `w-fit`, chosen by keyword. */
const W_KEYWORD: Record<string, string> = {
  full: 'w-full',
  auto: 'w-auto',
  screen: 'w-screen',
  fit: 'w-fit',
}

const H_KEYWORD: Record<string, string> = {
  full: 'h-full',
  auto: 'h-auto',
  screen: 'h-screen',
  fit: 'h-fit',
}

/** Layout escape hatch for the places a component would be overkill. */
export default function Box(props: BoxProps): React.ReactElement {
  const {
    component,
    display,
    p,
    px,
    py,
    m,
    mx,
    my,
    gap,
    w,
    h,
    alignItems,
    justifyContent,
    className,
    children,
    ...rest
  } = props

  const Component = component ?? 'div'

  let widthClass = ''
  if (typeof w === 'string') widthClass = W_KEYWORD[w] ?? ''
  else if (w !== undefined) widthClass = lookup(GAP_BOX_CLASSES, w)

  let heightClass = ''
  if (typeof h === 'string') heightClass = H_KEYWORD[h] ?? ''
  else if (h !== undefined) heightClass = lookup(GAP_BOX_CLASSES, h)

  return (
    <Component
      {...rest}
      className={cx(
        display ? DISPLAY_CLASSES[display] : undefined,
        lookup(PADDING_CLASSES, p),
        px !== undefined ? PX[px] : undefined,
        py !== undefined ? PY[py] : undefined,
        lookup(MARGIN_CLASSES, m),
        mx !== undefined ? MX[mx] : undefined,
        my !== undefined ? MY[my] : undefined,
        gap !== undefined ? lookup(GAP_BOX_CLASSES, gap) : undefined,
        widthClass,
        heightClass,
        alignItems ? ALIGN_ITEMS[alignItems] : undefined,
        justifyContent ? JUSTIFY[justifyContent] : undefined,
        className,
      )}
    >
      {children}
    </Component>
  )
}
