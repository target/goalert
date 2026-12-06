import React from 'react'
import { Divider, Grid, Typography } from '../../../ui'
import { ServiceChip } from '../../../util/ServiceChip'
import { FormField } from '../../../forms'
import Markdown from '../../../util/Markdown'

type FieldProps = {
  children: React.ReactNode
  label: string
}

function Field(props: FieldProps): React.JSX.Element {
  return (
    <Grid item xs={12}>
      <Typography variant='subtitle1' component='h3' className='pb-0'>
        {props.label}
      </Typography>

      <Divider />

      <div className='mt-2'>{props.children}</div>
    </Grid>
  )
}

export function CreateAlertConfirm(): React.JSX.Element {
  return (
    <Grid container spacing={2}>
      <FormField
        name='summary'
        required
        render={(p: { value: string }): React.JSX.Element => (
          <Field label='Summary'>
            <Typography variant='body1' component='p'>
              {p.value}
            </Typography>
          </Field>
        )}
      />
      <FormField
        name='details'
        render={(p: { value: string }): React.JSX.Element => (
          <Field label='Details'>
            <Typography variant='body1' component='div'>
              <Markdown value={p.value} />
            </Typography>
          </Field>
        )}
      />
      <FormField
        name='serviceIDs'
        render={(p: { value: string[] }): React.JSX.Element => (
          <Field label={`Selected Services (${p.value.length})`}>
            <div className='flex flex-wrap gap-1'>
              {p.value.map((id: string) => (
                <ServiceChip
                  key={id}
                  clickable={false}
                  id={id}
                  onClick={(e): void => e.preventDefault()}
                />
              ))}
            </div>
          </Field>
        )}
      />
    </Grid>
  )
}
