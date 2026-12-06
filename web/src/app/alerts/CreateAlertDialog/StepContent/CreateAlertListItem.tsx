import React from 'react'
import { ListItem, ListItemText, Typography } from '../../../ui'
import { OpenInNew } from '../../../icons'
import CopyText from '../../../util/CopyText'
import AppLink from '../../../util/AppLink'

export default function CreateAlertListItem(props: {
  id: string
}): React.JSX.Element {
  const { id } = props

  const alertURL = '/alerts/' + id

  return (
    <ListItem key={id} divider>
      <ListItemText
        disableTypography
        className='flex items-center justify-between'
      >
        <span>
          <Typography>
            <AppLink to={alertURL} newTab>
              #{id}
            </AppLink>
          </Typography>
        </span>

        <span className='flex items-start'>
          <CopyText value={alertURL} placement='left' asURL />
          <AppLink to={alertURL} newTab className='ml-3'>
            <OpenInNew className='h-4 w-4' />
          </AppLink>
        </span>
      </ListItemText>
    </ListItem>
  )
}
