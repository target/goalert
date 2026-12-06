import React from 'react'
import { cx } from '../ui/util'

export interface IconProps {
  /** Extra Tailwind classes. Size/color utilities override the `h-5 w-5` default. */
  className?: string
  style?: React.CSSProperties
  /**
   * Accessible name. When set, the icon is exposed to assistive tech via
   * `role='img'` + `aria-label` (and a `<title>`); otherwise it is hidden.
   */
  title?: string
  'aria-hidden'?: boolean | 'true' | 'false'
  'data-cy'?: string
  onClick?: React.MouseEventHandler<SVGSVGElement>
}

/**
 * Builds a 24x24 Material-style icon out of raw SVG path data.
 *
 * `fill='currentColor'` means a `text-*` utility colours the glyph, and the
 * `h-5 w-5` default (20px) can be overridden by passing `className`.
 */
export function makeIcon(
  paths: string[],
  displayName: string,
): React.FC<IconProps> {
  const Icon: React.FC<IconProps> = (props: IconProps): React.ReactElement => {
    const { className, style, title, onClick, ...rest } = props

    const a11y = title
      ? { role: 'img' as const, 'aria-label': title }
      : { 'aria-hidden': 'true' as const }

    return (
      <svg
        {...a11y}
        {...rest}
        className={cx('h-5 w-5', className)}
        style={style}
        onClick={onClick}
        viewBox='0 0 24 24'
        fill='currentColor'
        focusable='false'
      >
        {title !== undefined && <title>{title}</title>}
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    )
  }

  Icon.displayName = displayName

  return Icon
}
