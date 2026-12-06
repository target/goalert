import React from 'react'
import FormDialog from '../../dialogs/FormDialog'
import { gql, useQuery } from 'urql'
import { GenericError } from '../../error-pages'
import Spinner from '../../loading/components/Spinner'
import { GQLAPIKey } from '../../../schema'
import CopyText from '../../util/CopyText'

// query for getting existing API Keys
const query = gql`
  query gqlAPIKeysQuery {
    gqlAPIKeys {
      id
      name
      query
    }
  }
`

export default function AdminAPIKeyShowQueryDialog(props: {
  apiKeyID: string
  onClose: (yes: boolean) => void
}): React.JSX.Element {
  const [{ fetching, data, error }] = useQuery({
    query,
  })
  const { apiKeyID, onClose } = props

  if (fetching && !data) return <Spinner />
  if (error) return <GenericError error={error.message} />

  const key = data?.gqlAPIKeys?.find((d: GQLAPIKey) => {
    return d.id === apiKeyID
  })
  if (!key) throw new Error('API Key not found')

  return (
    <FormDialog
      title='API Key Query'
      alert
      subTitle={
        'This is the fixed query allowed for the API key: ' + key.name + '.'
      }
      loading={fetching}
      form={
        <div className='flex w-full min-w-0 flex-col gap-2'>
          <div className='w-full min-w-0'>
            <code className='text-base text-ink'>
              <pre className='overflow-x-auto rounded-md bg-surface-2 p-3'>
                {key.query}
              </pre>
            </code>
          </div>
          <div className='w-full min-w-0'>
            <CopyText title='Copy Query' value={key.query} placement='bottom' />
          </div>
          <div className='w-full min-w-0'>
            <CopyText
              title='Copy Query (as JSON)'
              value={JSON.stringify(key.query)}
              placement='bottom'
            />
          </div>
        </div>
      }
      onClose={onClose}
    />
  )
}
