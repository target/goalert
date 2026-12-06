import React from 'react'
import { PropTypes as p } from 'prop-types'
import { DialogContent, Typography } from '../../ui'
import { Error } from '../../icons'

/**
 * The error line inside a dialog.
 *
 * Renders a reserved blank line when there is no error, so that adding one does
 * not shift the rest of the dialog.
 */
function DialogContentError(props) {
  const { error, noPadding, ...other } = props
  const style = noPadding ? { paddingBottom: 0 } : null

  // maintains screen space if no error
  if (!error) {
    return (
      <DialogContent style={style} {...other}>
        <Typography component='p' variant='subtitle1' className='flex'>
          &nbsp;
        </Typography>
      </DialogContent>
    )
  }

  return (
    <DialogContent style={{ textAlign: 'center', ...style }} {...other}>
      <p className='ga-zoom-in flex items-center justify-center gap-1'>
        <Error className='text-err' />
        <span className='text-err'>{error}</span>
      </p>
    </DialogContent>
  )
}

DialogContentError.propTypes = {
  error: p.string,
  noPadding: p.bool,
}

export default DialogContentError
