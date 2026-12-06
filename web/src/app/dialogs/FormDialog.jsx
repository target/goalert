import React, { useState } from 'react'
import p from 'prop-types'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Tooltip,
  Typography,
} from '../ui'

import LoadingButton from '../loading/components/LoadingButton'
import DialogTitleWrapper from './components/DialogTitleWrapper'
import DialogContentError from './components/DialogContentError'
import { Form } from '../forms'
import ErrorBoundary from '../main/ErrorBoundary'
import Notices from '../details/Notices'
import { useIsWidthUp } from '../util/useWidth'

/**
 * The shared dialog wrapper for the app.
 *
 * Internals are Tailwind + the `ui/Dialog` primitive, which is a bottom sheet
 * on phones and a centered card from `sm` up — so `FormDialog` no longer has to
 * pick between a fade and a slide transition itself.
 *
 * Its exported props are unchanged; it is imported by ~50 files.
 */
export default function FormDialog(props) {
  const {
    alert,
    confirm = false,
    fullScreen,
    loading = false,
    primaryActionLabel, // remove from dialogProps spread
    maxWidth = 'sm',
    notices,
    onClose = () => {},
    onSubmit = () => {},
    subTitle, // can't be used in dialogProps spread
    title,
    onNext,
    onBack,
    fullHeight,
    nextTooltip,
    disableBackdropClose,
    disablePortal,
    disableSubmit,
    disableNext,
    ...dialogProps
  } = props

  const isWideScreen = useIsWidthUp('md')
  const [open, setOpen] = useState(true)
  const [attemptCount, setAttemptCount] = useState(0)

  // `grow` lets the caller let the dialog exceed the default max-width.
  const { grow, ...restDialogProps } = dialogProps

  const handleOnClose = () => {
    setOpen(false)
  }

  function renderForm() {
    const { form } = props

    // don't render empty space
    if (!form) {
      return null
    }

    return (
      <DialogContent className='h-full pt-2'>
        <Form
          style={{ paddingTop: '1em' }}
          id='dialog-form'
          className='flex h-full w-full flex-col'
          onSubmit={(e, valid) => {
            e.preventDefault()
            if (valid) {
              onSubmit()
            }
          }}
        >
          <ErrorBoundary>
            {/* pushes the caption to the bottom when there is room */}
            <div className={fullHeight ? 'h-full' : undefined}>{form}</div>
          </ErrorBoundary>
        </Form>
      </DialogContent>
    )
  }

  function renderCaption() {
    if (!props.caption) return null

    return (
      <DialogContent className='pb-0'>
        <Typography variant='caption'>{props.caption}</Typography>
      </DialogContent>
    )
  }

  function renderErrors() {
    const errors =
      typeof props.errors === 'function'
        ? props.errors()
        : (props?.errors ?? [])
    return errors.map((err, idx) => (
      <DialogContentError
        className='shrink-0 overflow-y-visible'
        error={err.message || err}
        key={idx}
        noPadding
      />
    ))
  }

  function renderActions() {
    if (alert) {
      return (
        <DialogActions>
          <Button onClick={handleOnClose} variant='contained'>
            {primaryActionLabel || 'Okay'}
          </Button>
        </DialogActions>
      )
    }

    const nextButton = (
      <Button
        variant='contained'
        color='secondary'
        disabled={loading || disableNext}
        onClick={onNext}
      >
        Next
      </Button>
    )

    return (
      <DialogActions>
        <Button
          disabled={loading}
          color='secondary'
          onClick={onBack || handleOnClose}
        >
          {onBack ? 'Back' : 'Cancel'}
        </Button>

        {onNext && nextTooltip ? (
          <Tooltip title={nextTooltip}>
            {/* wrapping in span as button may be disabled */}
            <span>{nextButton}</span>
          </Tooltip>
        ) : onNext ? (
          nextButton
        ) : null}

        <LoadingButton
          form='dialog-form'
          onClick={() => {
            setAttemptCount(attemptCount + 1)

            if (!props.form) {
              onSubmit()
            }
          }}
          attemptCount={attemptCount}
          buttonText={primaryActionLabel || (confirm ? 'Confirm' : 'Submit')}
          disabled={loading || disableSubmit}
          loading={loading}
          type='submit'
        />
      </DialogActions>
    )
  }

  const fs = fullScreen || (!isWideScreen && !confirm)
  return (
    <Dialog
      fullScreen={fs}
      maxWidth={grow ? false : maxWidth}
      className={grow ? 'sm:max-w-4xl' : undefined}
      open={open}
      onClose={() => {
        // Backdrop clicks only dismiss on wide screens, and never for an alert
        // or when the caller opts out.
        if (!isWideScreen || alert || disableBackdropClose) {
          return
        }
        handleOnClose()
      }}
      {...restDialogProps}
    >
      <Notices notices={notices} />
      <DialogTitleWrapper
        fullScreen={fs}
        onClose={handleOnClose}
        title={title}
        subTitle={subTitle}
      />
      {renderForm()}
      {renderCaption()}
      {renderErrors()}
      {renderActions()}
      {/* `ui/Dialog` unmounts immediately instead of animating out, so the
          parent's "closed" callback fires now rather than on transition end. */}
      {!open && onClose()}
    </Dialog>
  )
}

FormDialog.propTypes = {
  title: p.node.isRequired,
  subTitle: p.node,
  caption: p.node,

  errors: p.oneOfType([
    p.arrayOf(
      // this is an Error interface
      p.shape({
        message: p.string.isRequired,
      }),
    ),
    p.func,
  ]),

  form: p.node,
  loading: p.bool,
  alert: p.bool,
  confirm: p.bool,
  maxWidth: p.string,

  disablePortal: p.bool, // disable the portal behavior of the dialog

  disableNext: p.bool, // disables the next button while true
  disableSubmit: p.bool, // disables the submit button while true

  // overrides any of the main action button titles with this specific text
  primaryActionLabel: p.string,

  // Callback fired when the dialog has exited.
  onClose: p.func,

  onSubmit: p.func,

  // if onNext is specified the submit button will be replaced with a 'Next' button
  onNext: p.func,
  nextTooltip: p.string,

  // if onBack is specified the cancel button will be replaced with a 'Back' button
  onBack: p.func,

  // allow the dialog to grow beyond the normal max-width.
  grow: p.bool,

  // If true, the dialog will be full-screen
  fullScreen: p.bool,

  // notices to render; see details/Notices.tsx
  notices: p.arrayOf(p.object),

  // make dialog fill vertical space
  fullHeight: p.bool,

  disableBackdropClose: p.bool,

  // accepted for parity; the panel is styled with Tailwind now
  PaperProps: p.object,
}
