import React, { useEffect, useState } from 'react'
import { useQuery, gql } from 'urql'
import TextField, {
  TextFieldChangeEvent,
  TextFieldProps,
} from '../ui/TextField'
import type { TextFieldInputProps } from '../ui/TextField'
import { Check, Close } from '../icons'
import _ from 'lodash'
import { DEBOUNCE_DELAY } from '../config'

const isValidNumber = gql`
  query PhoneNumberValidate($number: String!) {
    phoneNumberInfo(number: $number) {
      id
      valid
    }
  }
`

const noSuspense = { suspense: false }

export default function TelTextField(
  props: TextFieldProps & { value: string },
): React.JSX.Element {
  const [phoneNumber, setPhoneNumber] = useState('')

  // debounce to set the phone number
  useEffect(() => {
    const t = setTimeout(() => {
      setPhoneNumber(props.value)
    }, DEBOUNCE_DELAY)
    return () => clearTimeout(t)
  }, [props.value])

  // check validation of the input phoneNumber through graphql
  const [{ data }] = useQuery({
    query: isValidNumber,
    variables: { number: phoneNumber },
    requestPolicy: 'cache-first',
    pause: !phoneNumber || props.disabled,
    context: noSuspense,
  })

  // fetch validation
  const valid = _.get(data, 'phoneNumberInfo.valid', null)

  let adorn: React.ReactNode
  if (!props.value) {
    // no adornment if empty
  } else if (valid) {
    adorn = <Check className='fill-ok' />
  } else if (valid === false) {
    adorn = <Close className='fill-err' />
  }

  let iprops: Partial<TextFieldInputProps> = {
    startAdornment: '+',
  }

  // if has inputProps from parent component, spread it in the iprops
  if (props.InputProps !== undefined) {
    iprops = {
      ...iprops,
      ...props.InputProps,
    }
  }

  // add live validation icon to the right of the textfield as an endAdornment
  if (adorn) {
    iprops = {
      endAdornment: adorn,
      ...iprops,
    }
  }

  // remove unwanted character
  function handleChange(event: TextFieldChangeEvent): void {
    const onChange = props.onChange
    if (!onChange) return

    const raw = event.target.value
    if (!raw) return (onChange as (v: string) => void)(raw)

    // ignore SID being pasted in
    if (raw.toLowerCase().startsWith('mg')) return

    event.target.value = '+' + raw.replace(/[^0-9]/g, '')
    return (onChange as (v: string) => void)(event.target.value)
  }

  return (
    <TextField
      fullWidth
      {...props}
      InputProps={iprops}
      type={props.type || 'tel'}
      helperText={
        props.helperText ||
        'Include country code e.g. +1 (USA), +91 (India), +44 (UK)'
      }
      onChange={handleChange}
      value={(props.value || '').replace(/[^0-9]/g, '')}
    />
  )
}
