import React from 'react'
import { Alert, List, ListItem, ListItemText, Typography, cx } from '../ui'
import { FormContainer } from '../forms'
import _, { defaultTo } from 'lodash'
import {
  StringInput,
  StringListInput,
  IntegerInput,
  BoolInput,
} from './AdminFieldComponents'
import { ConfigType, ConfigValue } from '../../schema'

const components: Record<
  ConfigType,
  React.ComponentType<React.ComponentProps<typeof StringInput>>
> = {
  string: StringInput,
  stringList: StringListInput,
  integer: IntegerInput,
  boolean: BoolInput,
}

interface FieldProps extends ConfigValue {
  label: string
}

interface AdminSectionProps {
  headerNote?: string
  value: { [id: string]: string }
  fields: FieldProps[]
  onChange: (id: string, value: null | string) => void
}

/**
 * One config field.
 *
 * Stacks label-over-field below `md` and puts them side by side above, so a
 * long description and its control do not fight over 375px.
 */
function FieldRow(props: {
  field: FieldProps
  fieldValue: string
  selected: boolean
  divider: boolean
  onChange: (value: null | string) => void
}): React.JSX.Element {
  const { field: f, selected, divider, onChange } = props
  const Field = components[f.type]

  return (
    <ListItem
      divider={divider}
      alignItems='flex-start'
      className={cx(
        'flex-col md:flex-row md:items-center',
        selected && 'bg-brand-soft',
      )}
    >
      <ListItemText
        className='min-w-0 md:max-w-[50%]'
        primary={(f.deprecated ? '* ' : '') + f.label}
        secondary={
          f.deprecated ? (
            <React.Fragment>
              <Alert severity='warning' className='mb-2'>
                Deprecated: {f.deprecated}
              </Alert>
              {f.description}
            </React.Fragment>
          ) : (
            f.description
          )
        }
      />
      <div className='flex w-full min-w-0 justify-start md:w-[35%] md:justify-end'>
        <Field
          name={f.id}
          value={props.fieldValue}
          password={f.password}
          onChange={onChange}
        />
      </div>
    </ListItem>
  )
}

export default function AdminSection(
  props: AdminSectionProps,
): React.JSX.Element {
  // TODO: add 'reset to default' buttons
  const { fields, value, headerNote } = props

  return (
    <FormContainer>
      <List>
        {headerNote && (
          <ListItem>
            <ListItemText
              disableTypography
              secondary={
                <Typography color='textSecondary' className='italic'>
                  {headerNote}
                </Typography>
              }
            />
          </ListItem>
        )}
        {fields.map((f: FieldProps, idx: number) => (
          <FieldRow
            key={f.id}
            field={f}
            fieldValue={defaultTo(value[f.id], f.value)}
            selected={_.has(value, f.id)}
            divider={idx !== fields.length - 1}
            onChange={(val: null | string): void =>
              props.onChange(f.id, val === f.value ? null : val)
            }
          />
        ))}
      </List>
    </FormContainer>
  )
}
