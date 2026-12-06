import React from 'react'
import { FormContainer, FormField } from '../forms'
import { Grid, MenuItem, TextField } from '../ui'
import { IntegrationKeyType } from '../../schema'
import { FieldError } from '../util/errutil'
import { useFeatures } from '../util/RequireConfig'

export interface Value {
  name: string
  type: IntegrationKeyType
}

interface IntegrationKeyFormProps {
  value: Value

  errors: FieldError[]

  onChange: (val: Value) => void

  // can be deleted when FormContainer.js is converted to ts
  disabled: boolean
}

export default function IntegrationKeyForm(
  props: IntegrationKeyFormProps,
): JSX.Element {
  const types = useFeatures().integrationKeyTypes

  const { ...formProps } = props
  return (
    <FormContainer {...formProps} optionalLabels>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <FormField
            fullWidth
            component={TextField}
            label='Name'
            name='name'
            required
          />
        </Grid>
        <Grid item xs={12}>
          <FormField
            fullWidth
            component={TextField}
            select
            required
            label='Type'
            name='type'
          >
            {types.map((t) => (
              <MenuItem disabled={!t.enabled} key={t.id} value={t.id}>
                {t.name}
              </MenuItem>
            ))}
          </FormField>
        </Grid>
      </Grid>
    </FormContainer>
  )
}
