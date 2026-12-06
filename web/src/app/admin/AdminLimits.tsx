import React, { useState } from 'react'
import { useQuery, gql } from 'urql'
import { Button, Card } from '../ui'
import { startCase, isEmpty } from 'lodash'
import AdminDialog from './AdminDialog'
import { Form } from '../forms'
import AdminSection from './AdminSection'
import Spinner from '../loading/components/Spinner'
import { GenericError } from '../error-pages'

const query = gql`
  query getLimits {
    values: systemLimits {
      id
      description
      value
    }
  }
`

const mutation = gql`
  mutation ($input: [SystemLimitInput!]!) {
    setSystemLimits(input: $input)
  }
`

interface LimitsValues {
  [id: string]: string
}

export default function AdminLimits(): React.JSX.Element {
  const [confirm, setConfirm] = useState(false)
  const [values, setValues] = useState({})

  const [{ data, fetching, error }] = useQuery({ query })

  if (error) {
    return <GenericError error={error.message} />
  }

  if (fetching && !data) {
    return <Spinner />
  }

  const updateValue = (id: string, value: null | string): void => {
    const newVal: LimitsValues = { ...values }

    if (value === null) {
      delete newVal[id]
    } else {
      newVal[id] = value
    }

    setValues(newVal)
  }

  return (
    <div className='flex w-full min-w-0 justify-center'>
      <div className='flex w-full min-w-0 flex-col gap-2 md:max-w-[65%]'>
        <div className='flex flex-wrap justify-end gap-2'>
          <Button
            data-cy='reset'
            variant='outlined'
            disabled={isEmpty(values)}
            onClick={(): void => setValues({})}
          >
            Reset
          </Button>
          <Button
            data-cy='save'
            variant='outlined'
            disabled={isEmpty(values)}
            onClick={(): void => setConfirm(true)}
          >
            Save
          </Button>
        </div>

        {confirm && (
          <AdminDialog
            query={query}
            mutation={mutation}
            value={values}
            onClose={() => setConfirm(false)}
            onComplete={() => {
              setValues({})
              setConfirm(false)
            }}
          />
        )}

        <div className='w-full min-w-0'>
          <Form>
            <Card>
              <AdminSection
                value={values}
                onChange={(id: string, value: null | string) =>
                  updateValue(id, value)
                }
                headerNote='Set limits to -1 to disable.'
                fields={data.values.map(
                  (f: { id: string; description: string; value: number }) => ({
                    id: f.id,
                    type: 'integer' as const,
                    description: f.description,
                    value: f.value.toString(),
                    label: startCase(f.id.replace(/([a-z])([A-Z])/g, '$1 $2')),
                    password: false,
                  }),
                )}
              />
            </Card>
          </Form>
        </div>
      </div>
    </div>
  )
}
