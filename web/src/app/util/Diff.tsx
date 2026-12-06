import React from 'react'
import { diffChars, diffWords, Change } from 'diff'
import Typography from '../ui/Typography'

interface DiffProps {
  oldValue: string
  newValue: string
  type: 'chars' | 'words'
}

/*
 * Diff displays a difference in characters
 * or words from an old and new value.
 *
 * The highlight colours are pure CSS, so light and dark mode need no JS.
 */
const OLD_LINE = 'bg-err-soft text-ink'
const NEW_LINE = 'bg-ok-soft text-ink'
const OLD_PART = 'bg-err/25'
const NEW_PART = 'bg-ok/25'

export default function Diff(props: DiffProps): React.JSX.Element {
  const { oldValue, newValue, type } = props

  let diff: Change[] = []
  if (type === 'chars') diff = diffChars(oldValue, newValue)
  if (type === 'words') diff = diffWords(oldValue, newValue)

  const oldWithRemoved = diff.map((part, idx) => {
    if (part.added) return

    return (
      <span key={idx} className={part.removed ? OLD_PART : undefined}>
        {part.value}
      </span>
    )
  })

  const newWithAdded = diff.map((part, idx) => {
    if (part.removed) return

    return (
      <span key={idx} className={part.added ? NEW_PART : undefined}>
        {part.value}
      </span>
    )
  })

  const hideRemoved = diff.length === 1 && diff[0].added // net new string
  const hideAdded = diff.length === 1 && diff[0].removed // deleted whole string

  return (
    <React.Fragment>
      {!hideRemoved && (
        <Typography className={`break-words ${OLD_LINE}`} data-cy='old'>
          <span className='inline-block min-w-8'>&nbsp;-</span>
          {oldWithRemoved}
        </Typography>
      )}
      {!hideAdded && (
        <Typography className={`break-words ${NEW_LINE}`} data-cy='new'>
          <span className='inline-block min-w-8'>&nbsp;+</span>
          {newWithAdded}
        </Typography>
      )}
    </React.Fragment>
  )
}
