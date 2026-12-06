import React, { useState } from 'react'
import copyToClipboard from './copyToClipboard'
import { ContentCopy } from '../icons'
import AppLink from './AppLink'
import Tooltip from '../ui/Tooltip'

interface CopyTextProps {
  placement?: 'top' | 'bottom' | 'left' | 'right'
  title?: React.ReactNode
  value: string
  asURL?: boolean
  noTypography?: boolean
}

const COPY_CLASSES =
  'inline-flex w-fit max-w-full cursor-pointer items-center break-all align-middle'

function CopyIcon({ title }: { title?: React.ReactNode }): React.JSX.Element {
  return (
    <ContentCopy
      aria-hidden
      className={title ? 'mr-1 shrink-0 text-brand' : 'shrink-0 text-brand'}
    />
  )
}

export default function CopyText(props: CopyTextProps): React.JSX.Element {
  const [copied, setCopied] = useState(false)

  const copy = (): void => {
    copyToClipboard(props.value)
    setCopied(true)
  }

  // Enter is handled on keydown: `onKeyPress` is deprecated and does not fire
  // for every key in every browser.
  const onKeyDown = (
    event: React.KeyboardEvent<HTMLAnchorElement | HTMLSpanElement>,
  ): void => {
    if (event.key !== 'Enter') return
    copy()
  }

  let content: React.ReactNode

  if (props.asURL) {
    content = (
      <AppLink
        className={COPY_CLASSES}
        to={props.value}
        onClick={(e) => {
          const tgt = e.currentTarget.href

          e.preventDefault()
          copyToClipboard(tgt.replace(/^mailto:/, ''))
          setCopied(true)
        }}
      >
        <CopyIcon title={props.title} />
        {props.title}
      </AppLink>
    )
  } else if (props.noTypography) {
    content = (
      <span
        className={`${COPY_CLASSES} underline underline-offset-4 [text-decoration-style:dotted]`}
        role='button'
        tabIndex={0}
        onClick={copy}
        onKeyDown={onKeyDown}
      >
        <CopyIcon title={props.title} />
        {props.title}
      </span>
    )
  } else {
    content = (
      <span
        className={COPY_CLASSES}
        role='button'
        tabIndex={0}
        onClick={copy}
        onKeyDown={onKeyDown}
      >
        <CopyIcon title={props.title} />
        {props.title}
      </span>
    )
  }

  return (
    <Tooltip title={copied ? 'Copied!' : 'Copy'} placement={props.placement}>
      {content}
    </Tooltip>
  )
}
