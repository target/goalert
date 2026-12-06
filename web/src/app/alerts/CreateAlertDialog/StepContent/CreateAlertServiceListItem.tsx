import React from 'react'
import { gql, useQuery } from '@apollo/client'
import { ListItem, ListItemText, Typography } from '../../../ui'
import { OpenInNew } from '../../../icons'
import AppLink from '../../../util/AppLink'

const serviceQuery = gql`
  query service($id: ID!) {
    service(id: $id) {
      id
      name
    }
  }
`

interface CreateAlertServiceListItemProps {
  id: string
  err?: string
}

export default function CreateAlertServiceListItem(
  props: CreateAlertServiceListItemProps,
): React.JSX.Element {
  const { id, err } = props

  const {
    data,
    loading,
    error: queryError,
  } = useQuery(serviceQuery, {
    variables: {
      id,
    },
  })

  const { service } = data || {}

  if (!data && loading) return <div>Loading...</div>
  if (queryError) return <div>Error fetching data.</div>

  const serviceURL = '/services/' + id + '/alerts'

  return (
    <ListItem key={id} divider>
      <ListItemText
        disableTypography
        className='flex items-center justify-between'
      >
        <span>
          <Typography>
            <AppLink to={serviceURL} newTab>
              {service.name}
            </AppLink>
          </Typography>
          <Typography color='error' variant='caption'>
            {err}
          </Typography>
        </span>

        <AppLink to={serviceURL} newTab>
          <OpenInNew className='h-4 w-4' />
        </AppLink>
      </ListItemText>
    </ListItem>
  )
}
