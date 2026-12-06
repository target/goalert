import React, { useEffect, useState } from 'react'
import { useQuery, gql } from 'urql'
import { DEBOUNCE_DELAY } from '../config'
import { DestinationFieldConfig, DestinationType } from '../../schema'
import { HelperText } from '../forms'
import { TextField, TextFieldChangeEvent } from '../ui'
import { Check, Close } from '../icons'

const isValidValue = gql`
  query ValidateDestination($input: DestinationFieldValidateInput!) {
    destinationFieldValidate(input: $input)
  }
`

const noSuspense = { suspense: false }

function trimPrefix(value: string, prefix: string): string {
  if (!prefix) return value
  if (!value) return value
  while (value.startsWith(prefix)) {
    value = value.slice(prefix.length)
  }
  return value
}

export type DestinationInputDirectProps = Partial<DestinationFieldConfig> & {
  value: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  destType: DestinationType

  disabled?: boolean
  error?: string
}

/**
 * DestinationInputDirect is a text field that allows the user to enter a
 * destination directly. It supports validation and live feedback.
 *
 * You should almost never use this component directly. Instead, use
 * DestinationField, which will select the correct component based on the
 * destination type.
 */
export default function DestinationInputDirect(
  props: DestinationInputDirectProps,
): JSX.Element {
  const [debouncedValue, setDebouncedValue] = useState(props.value)

  // debounce the input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(props.value)
    }, DEBOUNCE_DELAY)
    return () => {
      clearTimeout(handler)
    }
  }, [props.value])

  // check validation of the input value through graphql
  const [{ data }] = useQuery<{ destinationFieldValidate: boolean }>({
    query: isValidValue,
    variables: {
      input: {
        destType: props.destType,
        value: debouncedValue,
        fieldID: props.fieldID,
      },
    },
    requestPolicy: 'cache-first',
    pause: !props.value || props.disabled || !props.supportsValidation,
    context: noSuspense,
  })

  // fetch validation
  const valid = !!data?.destinationFieldValidate

  let adorn: React.JSX.Element | null = null
  if (props.value && props.supportsValidation) {
    if (valid) {
      adorn = <Check data-testid='CheckIcon' className='text-ok' />
    } else {
      adorn = <Close data-testid='CloseIcon' className='text-err' />
    }
  }

  // remove unwanted character
  function handleChange(e: TextFieldChangeEvent): void {
    const event = e as React.ChangeEvent<HTMLInputElement>

    if (!props.onChange) return
    if (!event.target.value) return props.onChange(event)

    if (props.inputType === 'tel') {
      event.target.value = event.target.value.replace(/[^0-9+]/g, '')
    }

    event.target.value = (props.prefix || '') + event.target.value
    return props.onChange(event)
  }

  return (
    <TextField
      fullWidth
      name={props.fieldID}
      disabled={props.disabled}
      type={props.inputType}
      placeholder={props.placeholderText}
      label={props.label}
      helperText={
        <HelperText
          error={props.error}
          hint={props.hint}
          hintURL={props.hintURL}
        />
      }
      onChange={handleChange}
      value={trimPrefix(props.value, props.prefix || '')}
      error={!!props.error}
      InputProps={
        props.prefix
          ? { startAdornment: <React.Fragment>{props.prefix}</React.Fragment> }
          : adorn && props.value === debouncedValue && !props.disabled
            ? { endAdornment: adorn }
            : undefined
      }
    />
  )
}
