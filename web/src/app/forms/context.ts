import React from 'react'

type FormContainerContextValue = {
  onChange: (fieldName: string, value: unknown) => void
  disabled: boolean
  errors: unknown[]
  value: Record<string, unknown>
  addField: (fieldName: string, validate: FieldValidator) => () => void
  setValidationError: (fieldName: string, errMsg: string) => void | (() => void)
  optionalLabels: boolean
}

type FieldValidator = (value: unknown) => Error | void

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
  addSubmitCheck: (check: () => boolean) => () => void
}

export const FormContext = React.createContext<FormContextValue>({
  disabled: false,
  addSubmitCheck: () => () => {},
})
FormContext.displayName = 'FormContext'
