import React from 'react'
import FormDialog from '../../dialogs/FormDialog'
import { GQLAPIKey } from '../../../schema'
import { Grid, useTheme } from '@mui/material'
import CopyText from '../../util/CopyText'

// AdminAPIKeyShowQueryDialog shows the fixed query of an API key. It is also
// used from the user's profile, so it takes the key as a prop rather than
// fetching it from the admin-only key list.
export default function AdminAPIKeyShowQueryDialog(props: {
  apiKey: Pick<GQLAPIKey, 'name' | 'query'>
  onClose: (yes: boolean) => void
}): React.JSX.Element {
  const theme = useTheme()
  const { apiKey: key, onClose } = props

  return (
    <FormDialog
      title='API Key Query'
      alert
      subTitle={
        'This is the fixed query allowed for the API key: ' + key.name + '.'
      }
      form={
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <code
              style={{
                fontSize: 'large',
                color: theme.palette.getContrastText(
                  theme.palette.secondary.main,
                ),
              }}
            >
              <pre
                style={{
                  backgroundColor: theme.palette.secondary.main,
                  padding: 12,
                  borderRadius: 6,
                }}
              >
                {key.query}
              </pre>
            </code>
          </Grid>
          <Grid item xs={12}>
            <CopyText title='Copy Query' value={key.query} placement='bottom' />
          </Grid>
          <Grid item xs={12}>
            <CopyText
              title='Copy Query (as JSON)'
              value={JSON.stringify(key.query)}
              placement='bottom'
            />
          </Grid>
        </Grid>
      }
      onClose={onClose}
    />
  )
}
