import React, { FormEvent, useRef } from 'react'
import { FormContext } from './context'

type FormProps = Omit<
  React.FormHTMLAttributes<HTMLFormElement>,
  'onSubmit'
> & {
  onSubmit?: (event: FormEvent<HTMLFormElement>, isValid: boolean) => void
  disabled?: boolean
}

export function Form({
  onSubmit,
  disabled = false,
  children,
  ...formProps
}: FormProps) {
  const checks = useRef<Array<() => boolean>>([])

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    const valid = !checks.current.some((check) => !check())
    onSubmit?.(e, valid)
  }

  function addSubmitCheck(checkFn: () => boolean) {
    checks.current.push(checkFn)
    return () => {
      checks.current = checks.current.filter((fn) => fn !== checkFn)
    }
  }

  return (
    <form {...formProps} onSubmit={handleFormSubmit}>
      <FormContext.Provider value={{ disabled, addSubmitCheck }}>
        {children}
      </FormContext.Provider>
    </form>
  )
}
