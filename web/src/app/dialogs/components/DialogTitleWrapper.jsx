import React from 'react'
import { PropTypes as p } from 'prop-types'
import { DialogTitle, IconButton, Typography } from '../../ui'
import { Close } from '../../icons'
import OtherActions from '../../util/OtherActions'

/**
 * Renders a fullscreen dialog with an app bar if on a small
 * or mobile screen, and a standard dialog title otherwise.
 */
function DialogTitleWrapper(props) {
  const {
    closeIcon = <Close />,
    fullScreen = false,
    toolbarItems = [],
    onClose = undefined,
    actions = [],
    subTitle = '',
    title = '',
  } = props

  let menu
  if (actions.length === 0) {
    menu = null
  } else if (fullScreen) {
    menu = (
      <div className='ml-auto'>
        <OtherActions actions={actions} />
      </div>
    )
  } else {
    menu = (
      <div className='ml-auto pr-4'>
        <OtherActions actions={actions} />
      </div>
    )
  }

  let subtitle
  if (subTitle) {
    subtitle = (
      <div className='shrink-0 px-4 pt-3'>
        {typeof subTitle !== 'string' ? (
          subTitle
        ) : (
          <Typography variant='subtitle1' component='p'>
            {subTitle}
          </Typography>
        )}
      </div>
    )
  }

  if (fullScreen) {
    return (
      <React.Fragment>
        <div className='sticky top-0 z-10 mb-4 flex min-h-14 flex-wrap items-center gap-2 border-b border-line bg-surface px-4 shadow-sm'>
          {onClose && (
            <IconButton
              onClick={onClose}
              aria-label='Close'
              className='order-first'
            >
              {closeIcon}
            </IconButton>
          )}
          {typeof title === 'string' ? (
            <Typography
              data-cy='dialog-title'
              variant='h6'
              component='h6'
              className='min-w-0 flex-1 truncate'
            >
              {title}
            </Typography>
          ) : (
            <div data-cy='dialog-title' className='min-w-0 flex-1'>
              {title}
            </div>
          )}
          {toolbarItems}
          {menu}
        </div>
        {subtitle}
      </React.Fragment>
    )
  }

  return (
    <React.Fragment>
      <DialogTitle key='title' data-cy='dialog-title' className='pr-14'>
        {title}
      </DialogTitle>
      {subtitle}
      {menu}
    </React.Fragment>
  )
}

DialogTitleWrapper.propTypes = {
  fullScreen: p.bool.isRequired,
  closeIcon: p.object,
  toolbarItems: p.array, // list of JSX items to display on the toolbar
  title: p.node.isRequired,
  subTitle: p.node,
  onClose: p.func,
  actions: p.array, // list of actions to display as list items from option icon
}

export default DialogTitleWrapper
