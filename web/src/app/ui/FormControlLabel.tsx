import React from 'react'
import Radio from './Radio'
import { useRadioGroup } from './RadioGroupContext'
import { cx } from './util'

export interface FormControlLabelProps
  extends Omit<React.HTMLAttributes<HTMLLabelElement>, 'onChange'> {
  /** The control this label belongs to; normally `<Radio />` or `<Switch />`. */
  control?: React.ReactElement
  label?: React.ReactNode
  /** Placement of `label` relative to `control`. */
  labelPlacement?: 'end' | 'start' | 'top' | 'bottom'
  /** Accepted for MUI parity; the group's context decides which is checked. */
  checked?: boolean
  defaultChecked?: boolean
  /** The value this option reports to `RadioGroup`'s change handler. */
  value?: string
  disabled?: boolean
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

/**
 * A clickable `<label>` pairing a control with its text.
 *
 * Because the label wraps the control, clicking the text activates it and the
 * `<input>` inside stays reachable by `.find('input')`. Inside a `RadioGroup`
 * the control's `name` is injected from the group's context, so
 * `<Radio />` needs no props of its own; the group also stands its own change
 * handler in when the label does not have one, which is what keeps
 * `<RadioGroup value=… onChange=…><FormControlLabel control={<Radio />} /></RadioGroup>`
 * working without a handler on the label.
 *
 * MUI puts `value` on both the label and the radio. Here the label owns it and
 * mirrors it onto the control, so `control={<Radio />}` stays prop-free at
 * every call site and the group still sees the option's value in
 * `event.target.value`.
 */
export default function FormControlLabel(
  props: FormControlLabelProps,
): React.ReactElement {
  const {
    control,
    label,
    labelPlacement = 'end',
    value,
    checked: _checked,
    defaultChecked: _defaultChecked,
    disabled: disabledProp,
    className,
    children,
    ...rest
  } = props

  const group = useRadioGroup()

  let controlElement = control
  if (controlElement && group) {
    /*
     * Only `Radio` reports a value, so only it is wired to the group's
     * selection; a `Switch`/`Checkbox` is left alone apart from `name` and
     * `disabled`.
     */
    const isRadio = controlElement.type === Radio
    /*
     * The group's `disabled` covers the whole group; the label's own `disabled`
     * disables just this option.
     */
    const optionDisabled =
      group.disabled || disabledProp === true || props.disabled === true
    controlElement = React.cloneElement(controlElement, {
      ...(group.name === undefined ? {} : { name: group.name }),
      ...(isRadio
        ? {
            value,
            onChange: group.onChange,
            checked: group.value === value,
          }
        : {}),
      ...(optionDisabled ? { disabled: true } : {}),
    })
  }

  const disabled = disabledProp || group?.disabled === true
  const vertical = labelPlacement === 'top' || labelPlacement === 'bottom'
  const labelFirst = labelPlacement === 'start' || labelPlacement === 'top'

  return (
    <label
      {...(rest as React.LabelHTMLAttributes<HTMLLabelElement>)}
      className={cx(
        'ga-radio-row',
        vertical && 'flex-col items-start gap-1',
        labelFirst && 'flex-col-reverse items-start gap-1',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      {controlElement}
      <span className='pt-2'>{label ?? children}</span>
    </label>
  )
}
