import React, { useContext, useEffect } from 'react'
import p from 'prop-types'
import { get, isEmpty } from 'lodash'
import { cx } from '../ui/util'
import AppLink from '../util/AppLink'
import { FormContainerContext } from './context'

/**
 * A MUI `FormHelperText`, in Tailwind.
 *
 * Errors and hints share one line box so a field's height does not jump when
 * the message changes.
 */
function HelperLine(props) {
  return (
    <span
      className={cx(
        'mt-1 block text-xs',
        props.error ? 'font-medium text-err' : 'text-ink-faint',
      )}
    >
      {props.children}
    </span>
  )
}

/**
 * Renders a field's hint or error message.
 *
 * `charCount` puts the counter on the same line, right-aligned.
 */
function renderFormHelperText(props) {
  const { error, hint, count, fieldName, lengthOf } = props

  let message = null
  let isError = false

  if (!props.noError && error?.helpLink) {
    isError = true
    message = (
      <AppLink data-cy='error-help-link' newTab to={error.helpLink}>
        {error.message?.replace(/^./, (str) => str.toUpperCase())}
      </AppLink>
    )
  } else if (!props.noError && error?.message) {
    isError = true
    message = error.message.replace(/^./, (str) => str.toUpperCase())
  } else if (hint) {
    message = hint
  } else if (!count) {
    return null
  }

  if (!message) return null

  if (!count) return <HelperLine error={isError}>{message}</HelperLine>

  // Counter on the same line, right-aligned under the field.
  return (
    <span className='flex items-baseline justify-between gap-3'>
      <HelperLine error={isError}>{message}</HelperLine>
      <HelperLine error={isError}>
        {lengthOf(fieldName)}/{count}
      </HelperLine>
    </span>
  )
}

export function FormField(props) {
  const {
    errors,
    value,
    onChange,
    addField,
    disabled: containerDisabled,
    optionalLabels,
  } = useContext(FormContainerContext)

  const {
    errorName,
    name,
    noError,
    component: Component,
    render,
    fieldName: _fieldName,
    formLabel,
    required,
    validate = () => {},
    disabled: fieldDisabled,
    hint,
    label,
    InputLabelProps: _inputProps,
    mapValue = (v) => v,
    mapOnChangeValue = (v) => v,
    min,
    max,
    checkbox,
    float,
    charCount,
    ...otherFieldProps
  } = props

  const fieldName = _fieldName || name

  const validateField = (val) => {
    if (
      required &&
      !['boolean', 'number'].includes(typeof val) &&
      isEmpty(val)
    ) {
      return new Error('Required field.')
    }

    return validate(val)
  }

  useEffect(() => {
    return addField(fieldName, validateField)
  }, [required])

  // With `formLabel` the label is rendered above the control instead; otherwise
  // it is handed to the control as its `label` prop.
  //
  // When `optionalLabels` is on, an un-required field's label gains an
  // "(optional)" suffix.
  //
  // NOTE: an empty string label leaves a gap in an outlined field, so an empty
  // string falls back to `undefined`.
  const suffixedLabel =
    !required && optionalLabels && typeof label === 'string'
      ? label + ' (optional)'
      : label
  const componentLabel = formLabel ? undefined : suffixedLabel || undefined

  const fieldError = errors.find(
    (err) => err.field === (errorName || fieldName),
  )

  const fieldProps = {
    ...otherFieldProps,
    name,
    required,
    disabled: containerDisabled || fieldDisabled,
    hint,
    value: mapValue(get(value, fieldName), value),
    min,
    max,
    float,
    error: checkbox ? undefined : Boolean(fieldError),
  }

  let getValueOf = (e) => (e && e.target ? e.target.value : e)
  if (checkbox) {
    fieldProps.checked = fieldProps.value
    getValueOf = (e) => e.target.checked
  } else if (otherFieldProps.type === 'number') {
    fieldProps.value = String(fieldProps.value)
    getValueOf = (e) =>
      float ? parseFloat(e.target.value) : parseInt(e.target.value, 10)
  }

  fieldProps.onChange = (_value) => {
    let newValue = getValueOf(_value)
    if (fieldProps.type === 'number' && typeof fieldProps.min === 'number')
      newValue = Math.max(fieldProps.min, newValue)
    if (fieldProps.type === 'number' && typeof fieldProps.max === 'number')
      newValue = Math.min(fieldProps.max, newValue)
    onChange(fieldName, mapOnChangeValue(newValue, value))
  }

  if (render) return render(fieldProps)

  return (
    <span className={cx('block', fieldProps.fullWidth && 'w-full')}>
      {formLabel && (
        <label className='ga-label' htmlFor={name}>
          {suffixedLabel}
        </label>
      )}

      <Component {...fieldProps} label={componentLabel}>
        {fieldProps.children}
      </Component>

      {renderFormHelperText({
        error: fieldError,
        hint,
        count: charCount,
        fieldName,
        noError,
        lengthOf: (n) => {
          const v = get(value, n)
          return typeof v === 'string' || Array.isArray(v) ? v.length : 0
        },
      })}
    </span>
  )
}
FormField.propTypes = {
  // pass select dropdown items as children
  children: p.node,

  // one of component or render must be provided
  component: p.any,
  render: p.func,

  // mapValue can be used to map a value before it's passed to the form component
  mapValue: p.func,

  // mapOnChangeValue can be used to map a changed value from the component, before it's
  // passed to the parent form's state.
  mapOnChangeValue: p.func,

  onCreate: p.func,

  // Adjusts props for usage with a Checkbox component.
  checkbox: p.bool,

  // Allows entering decimal number into a numeric field.
  float: p.bool,

  className: p.string,

  // fieldName specifies the field used for
  // checking errors, change handlers, and value.
  //
  // If unset, it defaults to `name`.
  name: p.string.isRequired,
  fieldName: p.string,

  // min and max values specify the range to clamp a int value
  // expects an ISO timestamp, if string
  min: p.oneOfType([p.number, p.string]),
  max: p.oneOfType([p.number, p.string]),

  // softMin and softMax values specify the range to filter changes
  // expects an ISO timestamp, if string
  softMin: p.oneOfType([p.number, p.string]),
  softMax: p.oneOfType([p.number, p.string]),

  // softMinLabel and softMaxLabel values specify the label to display
  // if the softMin or softMax is exceeded.
  softMinLabel: p.string,
  softMaxLabel: p.string,

  // used if name is set,
  // but the error name is different from graphql responses
  errorName: p.string,

  // label above form component
  label: p.node,
  formLabel: p.bool, // use formLabel instead of label if true

  // required indicates the field may not be left blank.
  required: p.bool,

  // validate can be used to provide client-side validation of a
  // field.
  validate: p.func,

  // a hint for the user on a form field. errors take priority
  hint: p.node,

  // disable the form helper text for errors.
  noError: p.bool,

  step: p.oneOfType([p.number, p.string]),

  InputProps: p.object,
  SelectProps: p.object,

  disabled: p.bool,

  multiline: p.bool,
  rows: p.number,
  autoComplete: p.string,

  charCount: p.number,

  fullWidth: p.bool,

  placeholder: p.string,

  type: p.string,
  select: p.bool,
  timeZone: p.string,

  userID: p.string,

  value: p.oneOfType([p.string, p.arrayOf(p.string)]),

  multiple: p.bool,

  destFieldErrors: p.array,

  destType: p.string,
  options: p.arrayOf(
    p.shape({
      label: p.string,
      value: p.string,
    }),
  ),

  // material select stuff
  clientSideFilter: p.bool,
  disableCloseOnSelect: p.bool,
  optionsLimit: p.number,
  disablePortal: p.bool,
}
