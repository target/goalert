import React from 'react'
import { FormContainer, FormField, HelperText } from '../../forms'
import { FieldError } from '../../util/errutil'
import { CreateGQLAPIKeyInput } from '../../../schema'
import AdminAPIKeyExpirationField from './AdminAPIKeyExpirationField'
import { MenuItem, TextField } from '../../ui'
import GraphQLEditor from '../../editor/GraphQLEditor'

type AdminAPIKeyFormProps = {
  errors: FieldError[]

  // even while editing, we need all the fields
  value: CreateGQLAPIKeyInput
  onChange: (key: CreateGQLAPIKeyInput) => void

  create?: boolean
}

export default function AdminAPIKeyForm(
  props: AdminAPIKeyFormProps,
): React.JSX.Element {
  const queryError = props.errors.find((e) => e.field === 'query')?.message
  return (
    <FormContainer optionalLabels {...props}>
      <div className='flex w-full min-w-0 flex-col gap-2'>
        <div className='w-full min-w-0'>
          <FormField fullWidth name='name' required component={TextField} />
        </div>
        <div className='w-full min-w-0'>
          <FormField
            fullWidth
            name='description'
            multiline
            rows={4}
            required
            component={TextField}
            charCount={255}
            hint='Markdown Supported'
          />
        </div>
        <div className='w-full min-w-0'>
          <FormField
            fullWidth
            component={TextField}
            select
            required
            name='role'
            disabled={!props.create}
          >
            <MenuItem value='user' key='user'>
              User
            </MenuItem>
            <MenuItem value='admin' key='admin'>
              Admin
            </MenuItem>
          </FormField>
        </div>
        <div className='w-full min-w-0'>
          <FormField
            fullWidth
            component={AdminAPIKeyExpirationField}
            select
            required
            name='expiresAt'
            disabled={!props.create}
          />
        </div>
        <div className='w-full min-w-0'>
          <span className='block w-full'>
            <GraphQLEditor
              value={props.value.query}
              readOnly={!props.create}
              onChange={(query: string): void =>
                props.onChange({ ...props.value, query })
              }
              minHeight='20em'
              maxHeight='20em'
            />
            <HelperText
              hint={props.create ? '' : '(read-only)'}
              error={queryError}
            />
          </span>
        </div>
      </div>
    </FormContainer>
  )
}
