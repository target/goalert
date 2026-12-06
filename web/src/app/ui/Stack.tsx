import React from 'react'
import { ALIGN_ITEMS, FLEX_DIRECTION, FLEX_WRAP, JUSTIFY, cx } from './util'

export interface StackProps extends React.HTMLAttributes<HTMLDivElement> {
  direction?: keyof typeof FLEX_DIRECTION
  /** Gap between children, in Tailwind spacing steps. */
  spacing?: number
  /** Rendered between each child. */
  divider?: React.ReactNode
  alignItems?: keyof typeof ALIGN_ITEMS
  justifyContent?: keyof typeof JUSTIFY
  wrap?: keyof typeof FLEX_WRAP
  component?: React.ElementType
}

/** Gap classes, written out so the Tailwind scanner finds them. */
const GAP: Record<number, string> = {
  0: 'gap-0',
  0.5: 'gap-0.5',
  1: 'gap-1',
  1.5: 'gap-1.5',
  2: 'gap-2',
  2.5: 'gap-2.5',
  3: 'gap-3',
  3.5: 'gap-3.5',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  7: 'gap-7',
  8: 'gap-8',
  9: 'gap-9',
  10: 'gap-10',
}

export default function Stack(props: StackProps): React.ReactElement {
  const {
    direction = 'column',
    spacing = 0,
    divider,
    alignItems,
    justifyContent,
    wrap,
    component,
    className,
    children,
    ...rest
  } = props

  const Component = component ?? 'div'
  const gapClass = GAP[spacing] ?? GAP[0]

  const content =
    divider === undefined || divider === null || !Array.isArray(children)
      ? children
      : React.Children.map(
          children.filter(
            (child): boolean =>
              child !== null && child !== undefined && child !== false,
          ),
          (child, idx): React.ReactNode => {
            if (idx === 0) return child
            return (
              <React.Fragment key={idx}>
                {divider}
                {child}
              </React.Fragment>
            )
          },
        )

  return (
    <Component
      {...rest}
      className={cx(
        'flex',
        FLEX_DIRECTION[direction],
        gapClass,
        alignItems ? ALIGN_ITEMS[alignItems] : undefined,
        justifyContent ? JUSTIFY[justifyContent] : undefined,
        wrap ? FLEX_WRAP[wrap] : undefined,
        className,
      )}
    >
      {content}
    </Component>
  )
}
