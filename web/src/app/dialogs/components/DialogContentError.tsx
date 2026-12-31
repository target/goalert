import React from 'react'
import DialogContent, {
  type DialogContentProps,
} from '@mui/material/DialogContent'
import Typography from '@mui/material/Typography'
import Error from '@mui/icons-material/Error'
import { styles as globalStyles } from '../../styles/materialStyles'
import { Zoom } from '@mui/material'
import type { Theme } from '@mui/material/styles'

import makeStyles from '@mui/styles/makeStyles'

const useStyles = makeStyles((theme: Theme) => ({
  ...globalStyles(theme),
}))
type DialogContentErrorProps = DialogContentProps & {
  error?: string | null
  noPadding?: boolean
}

function DialogContentError(
  props: DialogContentErrorProps,
): React.ReactElement {
  const classes = useStyles()
  const { error, noPadding, ...other } = props
  const style = noPadding ? { paddingBottom: 0 } : undefined

  // maintains screen space if no error
  if (!error) {
    return (
      <DialogContent style={style}>
        <Typography
          component='p'
          variant='subtitle1'
          style={{ display: 'flex' }}
        >
          &nbsp;
        </Typography>
      </DialogContent>
    )
  }

  return (
    <DialogContent style={{ textAlign: 'center', ...style }} {...other}>
      <Zoom in>
        <Typography
          component='p'
          variant='subtitle1'
          style={{ display: 'flex' }}
        >
          <Error className={classes.error} />
          &nbsp;
          <span className={classes.error}>{error}</span>
        </Typography>
      </Zoom>
    </DialogContent>
  )
}

export default DialogContentError
