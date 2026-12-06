import React, { useState } from 'react'
import { IconButton, Switch, TextField, cx } from '../ui'

import { Visibility, VisibilityOff } from '../icons'
import TelTextField from '../util/TelTextField'

interface InputProps {
  type?: string
  name: string
  value: string
  password?: boolean
  onChange: (value: null | string) => void
  autoComplete?: string
  className?: string
}

export function StringInput(props: InputProps): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false)
  const { onChange, password, type = 'text' } = props

  const renderPasswordAdornment = (): React.ReactNode => {
    if (!password) return null

    return (
      <IconButton
        aria-label='Toggle password visibility'
        onClick={(): void => setShowPassword(!showPassword)}
        className='-mr-2 h-8 w-8'
      >
        {showPassword ? <VisibilityOff /> : <Visibility />}
      </IconButton>
    )
  }

  if (props.name === 'Twilio.FromNumber') {
    return (
      <TelTextField
        className={props.className}
        value={props.value}
        autoComplete={props.autoComplete}
        onChangeValue={onChange}
      />
    )
  }

  return (
    <TextField
      fullWidth
      autoComplete='new-password' // chrome keeps autofilling them, this stops it
      type={password && !showPassword ? 'password' : type}
      name={props.name}
      value={props.value}
      className={props.className}
      endAdornment={renderPasswordAdornment()}
      onChangeValue={onChange}
    />
  )
}

export const StringListInput = (props: InputProps): React.JSX.Element => {
  const value = props.value ? props.value.split('\n').concat('') : ['']
  return (
    <div className='flex w-full flex-col gap-1'>
      {value.map((val, idx) => (
        <StringInput
          key={idx}
          type={props.type}
          value={val}
          name={val ? props.name + '-' + idx : props.name + '-new-item'}
          onChange={(newVal: null | string): void =>
            props.onChange(
              value
                .slice(0, idx)
                .concat(newVal || '', ...value.slice(idx + 1))
                .filter((v: string) => v)
                .join('\n'),
            )
          }
          autoComplete='new-password'
          password={props.password}
        />
      ))}
    </div>
  )
}

export const IntegerInput = (props: InputProps): React.JSX.Element => (
  <TextField
    name={props.name}
    value={props.value}
    autoComplete={props.autoComplete}
    type='number'
    fullWidth
    className={props.className}
    min={0}
    max={9000}
    onChangeValue={props.onChange}
  />
)

export const BoolInput = (props: InputProps): React.JSX.Element => (
  <Switch
    name={props.name}
    value={props.value}
    className={cx('shrink-0', props.className)}
    checked={props.value === 'true'}
    onChange={(e: React.ChangeEvent<HTMLInputElement>): void =>
      props.onChange(e.target.checked ? 'true' : 'false')
    }
  />
)
