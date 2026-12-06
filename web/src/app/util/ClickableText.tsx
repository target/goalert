import React from 'react'
import Button from '../ui/Button'
import type { ButtonProps } from '../ui/Button'
import { cx } from '../ui/util'

/*
 * ClickableText is an inline text-only button. Anchor elements have become
 * entrenched with navigation by convention, so in-place actions are `<button>`s.
 *
 * It's recommended that clickable text is implemented using a button element
 * see https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/blob/master/docs/rules/anchor-is-valid.md
 */
export default function ClickableText(props: ButtonProps): React.JSX.Element {
  const { size = 'small', type = 'button', className, ...rest } = props

  return (
    <Button
      className={cx('align-baseline', className)}
      size={size}
      type={type}
      variant='text'
      {...rest}
    />
  )
}
