import React from 'react'
import { SentimentDissatisfied, SentimentVeryDissatisfied } from '../icons'
import Typography from '../ui/Typography'

interface ErrorsProps {
  error?: string
  type?: string
}

/*
 * The face is deliberately huge on a wide screen and capped by the container on
 * a narrow one, so `max-w` + `w-full` rather than the old `33vw` inline style.
 */
const FACE_CLASSES = 'mx-auto h-auto max-h-48 w-full max-w-48 text-ink-faint'

const WRAPPER_CLASSES = 'px-4 py-8 text-center text-ink'

export function PageNotFound(): React.JSX.Element {
  return (
    <div className={WRAPPER_CLASSES}>
      <SentimentDissatisfied aria-hidden className={FACE_CLASSES} />
      <Typography variant='h5'>
        Sorry, the page you were trying to reach could not be found.
      </Typography>
    </div>
  )
}

export function ObjectNotFound(props: ErrorsProps): React.JSX.Element {
  return (
    <div className={WRAPPER_CLASSES}>
      <SentimentDissatisfied aria-hidden className={FACE_CLASSES} />
      <Typography variant='h5'>
        Sorry, the {props.type || 'thing'} you were looking for could not be
        found.
      </Typography>
      <Typography variant='caption'>
        Someone may have deleted it, or it never existed.
      </Typography>
    </div>
  )
}

export function GenericError(props: ErrorsProps): React.JSX.Element {
  return (
    <div className={WRAPPER_CLASSES}>
      <SentimentVeryDissatisfied aria-hidden className={FACE_CLASSES} />
      <Typography variant='h5'>Sorry, an error occurred.</Typography>
      {props.error && (
        <Typography className='block' variant='caption'>
          {props.error}
        </Typography>
      )}
    </div>
  )
}
