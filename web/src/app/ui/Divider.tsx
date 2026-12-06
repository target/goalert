import React from 'react'
import { cx } from './util'

export interface DividerProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical'
  /** Sized to its parent when used inside a flex row. */
  flexItem?: boolean
  light?: boolean
  /** MUI parity; ignored. */
  variant?: 'fullWidth' | 'middle' | 'inset'
  textAlign?: 'left' | 'center' | 'right' | 'rightLeftCenter'
}

export default function Divider(props: DividerProps): React.ReactElement {
  const {
    orientation = 'horizontal',
    flexItem,
    light,
    variant: _variant,
    textAlign: _textAlign,
    className,
    ...rest
  } = props

  if (orientation === 'vertical') {
    return (
      <hr
        {...rest}
        className={cx(
          'h-auto w-px shrink-0 self-stretch border-0 border-l bg-line',
          light && 'opacity-60',
          flexItem && 'mx-1 self-center',
          className,
        )}
      />
    )
  }

  return (
    <hr
      {...rest}
      className={cx(
        'block h-px w-full shrink-0 border-0 bg-line',
        light && 'opacity-60',
        flexItem && 'my-1',
        className,
      )}
    />
  )
}
