import React from 'react'
import { cx } from './util'

export type TypographyVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'subtitle1'
  | 'subtitle2'
  | 'body1'
  | 'body2'
  | 'caption'
  | 'button'
  | 'overline'

export type TypographyColor =
  | 'initial'
  | 'inherit'
  | 'primary'
  | 'secondary'
  | 'textPrimary'
  | 'textSecondary'
  | 'textDisabled'
  | 'error'
  | 'highEmphasis'
  | 'mediumEmphasis'

export interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  variant?: TypographyVariant
  color?: TypographyColor
  align?: 'inherit' | 'left' | 'center' | 'right' | 'justify'
  gutterBottom?: boolean
  paragraph?: boolean
  noWrap?: boolean
  component?: React.ElementType
}

/** Mobile-first sizing: deliberately smaller than MUI's rem values. */
const VARIANT_CLASSES: Record<TypographyVariant, string> = {
  h1: 'text-3xl font-bold tracking-tight',
  h2: 'text-2xl font-bold tracking-tight',
  h3: 'text-xl font-semibold',
  h4: 'text-lg font-semibold',
  h5: 'text-base font-semibold',
  h6: 'text-sm font-semibold',
  subtitle1: 'text-base font-medium',
  subtitle2: 'text-sm font-medium',
  body1: 'text-base',
  body2: 'text-sm',
  caption: 'text-xs text-ink-soft',
  button: 'text-sm font-semibold',
  overline: 'text-xs font-semibold tracking-wide text-ink-soft uppercase',
}

const COLOR_CLASSES: Record<TypographyColor, string> = {
  initial: '',
  inherit: 'text-inherit',
  primary: 'text-brand',
  secondary: 'text-ink-soft',
  textPrimary: 'text-ink',
  textSecondary: 'text-ink-soft',
  textDisabled: 'text-ink-faint',
  error: 'text-err',
  highEmphasis: 'text-ink',
  mediumEmphasis: 'text-ink-soft',
}

const HEADING_TAGS: Record<string, React.ElementType> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
}

const ALIGN_CLASSES: Record<string, string> = {
  inherit: '',
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
  justify: 'text-justify',
}

export default function Typography(props: TypographyProps): React.ReactElement {
  const {
    variant = 'body1',
    color,
    align,
    gutterBottom,
    paragraph,
    noWrap,
    component,
    className,
    children,
    ...rest
  } = props

  const Component: React.ElementType = component ?? HEADING_TAGS[variant] ?? 'p'

  return (
    <Component
      {...rest}
      className={cx(
        VARIANT_CLASSES[variant],
        color ? COLOR_CLASSES[color] : undefined,
        align ? ALIGN_CLASSES[align] : undefined,
        gutterBottom && 'mb-2',
        paragraph && 'mb-4',
        noWrap && 'truncate',
        className,
      )}
    >
      {children}
    </Component>
  )
}
