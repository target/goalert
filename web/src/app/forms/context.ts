import React from 'react'

type FormContainerContextValue = {
  onChange: () => void
  disabled: boolean
  errors: unknown[]
  value: Record<string, unknown>
  addField: () => () => void
  setValidationError: () => void
  optionalLabels: boolean
}

export const FormContainerContext =
  React.createContext<FormContainerContextValue>({
    onChange: () => {},
    disabled: false,
    errors: [],
    value: {},
    addField: () => () => {},
    setValidationError: () => {},
    optionalLabels: false,
  })
FormContainerContext.displayName = 'FormContainerContext'

type FormContextValue = {
  disabled: boolean
  addSubmitCheck: () => () => void
}

export const FormContext = React.createContext<FormContextValue>({
  disabled: false,
  addSubmitCheck: () => () => {},
})
FormContext.displayName = 'FormContext'
