import React, { Suspense, useState } from 'react'
import { gql, useQuery } from 'urql'
import { Button, Card, CardContent, Chip, IconButton } from '../ui'
import CreateFAB from '../lists/CreateFAB'
import { ChevronDown, Trash, Add } from '../icons'
import IntegrationKeyCreateDialog from './IntegrationKeyCreateDialog'
import IntegrationKeyDeleteDialog from './IntegrationKeyDeleteDialog'
import CopyText from '../util/CopyText'
import AppLink from '../util/AppLink'
import { useIsWidthDown } from '../util/useWidth'
import Spinner from '../loading/components/Spinner'
import { GenericError } from '../error-pages'
import { IntegrationKey } from '../../schema'
import { useFeatures } from '../util/RequireConfig'
import CompList from '../lists/CompList'
import { CompListItemText } from '../lists/CompListItems'

const query = gql`
  query ($serviceID: ID!) {
    service(id: $serviceID) {
      id # need to tie the result to the correct record
      integrationKeys {
        id
        type
        name
        href
        externalSystemName
      }
    }
  }
`

const sortItems = (a: IntegrationKey, b: IntegrationKey): number => {
  const extA = a.externalSystemName || ''
  const extB = b.externalSystemName || ''
  if (extA.toLowerCase() < extB.toLowerCase()) return -1
  if (extA.toLowerCase() > extB.toLowerCase()) return 1
  if (extA < extB) return -1
  if (extA > extB) return 1
  if (a.name.toLowerCase() < b.name.toLowerCase()) return -1
  if (a.name.toLowerCase() > b.name.toLowerCase()) return 1
  if (a.name < b.name) return -1
  if (a.name > b.name) return 1
  return 0
}

export function IntegrationKeyDetails(props: {
  href: string
  label: string
  type: string
}): JSX.Element {
  const types = useFeatures().integrationKeyTypes
  const t = types.find((t) => t.id === props.type) || {
    enabled: false,
    name: props.type,
  }

  if (!t.enabled) {
    return (
      <React.Fragment>
        {t.name} integration keys are currently disabled.
      </React.Fragment>
    )
  }

  return <CopyText title={'Copy ' + props.label} value={props.href} asURL />
}

export default function IntegrationKeyList(props: {
  serviceID: string
}): JSX.Element {
  const isMobile = useIsWidthDown('md')
  const [create, setCreate] = useState<boolean>(false)
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null)
  const [showExternal, setShowExternal] = useState<boolean>(false)

  const [{ fetching, error, data }] = useQuery({
    query,
    variables: { serviceID: props.serviceID },
  })
  const types = useFeatures().integrationKeyTypes
  const typeLabel = (type: string): string =>
    types.find((t) => t.id === type)?.label || type

  if (fetching && !data) return <Spinner />
  if (error) return <GenericError error={error.message} />

  const keyActions = (key: IntegrationKey): React.ReactNode => {
    return (
      <IconButton
        title='Delete this key.'
        onClick={(): void => setDeleteDialog(key.id)}
        size='medium'
        aria-label='Delete this key.'
      >
        <Trash />
      </IconButton>
    )
  }

  const items = (data.service.integrationKeys || [])
    .slice()
    .sort(sortItems)
    .filter((key: IntegrationKey) => !key.externalSystemName)
    .map((key: IntegrationKey) => (
      <CompListItemText
        key={key.id}
        title={key.name}
        subText={
          <IntegrationKeyDetails
            key={key.id}
            href={key.href}
            label={typeLabel(key.type)}
            type={key.type}
          />
        }
        action={keyActions(key)}
      />
    ))

  const extItems = (data.service.integrationKeys || [])
    .slice()
    .sort(sortItems)
    .filter((key: IntegrationKey) => !!key.externalSystemName)
    .map((key: IntegrationKey) => (
      <CompListItemText
        key={key.id}
        title={key.name}
        subText={<Chip label={key.externalSystemName} className='mt-1' />}
        action={keyActions(key)}
      />
    ))

  return (
    <React.Fragment>
      <div className='mb-24'>
        <Card>
          <CardContent>
            <CompList
              data-cy='int-keys'
              note={
                <React.Fragment>
                  API Documentation is available{' '}
                  <AppLink to='/docs'>here</AppLink>.
                </React.Fragment>
              }
              emptyMessage='No integration keys exist for this service.'
              hideActionOnMobile
              action={
                <Button
                  variant='contained'
                  onClick={(): void => setCreate(true)}
                  startIcon={<Add />}
                  data-testid='create-key'
                >
                  Create Integration Key
                </Button>
              }
            >
              {items}
            </CompList>
            {!!extItems.length && (
              <div className='mr-3 ml-1.5'>
                <button
                  type='button'
                  onClick={(): void => setShowExternal(!showExternal)}
                  aria-expanded={showExternal}
                  className='flex min-h-11 w-full cursor-pointer items-center gap-2 text-left text-base font-medium text-ink'
                >
                  <ChevronDown
                    aria-hidden
                    className={
                      showExternal
                        ? 'transition-transform'
                        : '-rotate-90 transition-transform'
                    }
                  />
                  Externally Managed Keys
                </button>
                {showExternal && (
                  <div className='pt-2'>
                    <CompList note='These keys are managed by other applications.'>
                      {extItems}
                    </CompList>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      {isMobile && (
        <CreateFAB
          onClick={(): void => setCreate(true)}
          tooltip='Create Integration Key'
        />
      )}
      <Suspense>
        {create && (
          <IntegrationKeyCreateDialog
            serviceID={props.serviceID}
            onClose={(): void => setCreate(false)}
          />
        )}
        {deleteDialog && (
          <IntegrationKeyDeleteDialog
            integrationKeyID={deleteDialog}
            onClose={(): void => setDeleteDialog(null)}
          />
        )}
      </Suspense>
    </React.Fragment>
  )
}
