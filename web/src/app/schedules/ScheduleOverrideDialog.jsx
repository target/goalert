import React, { useContext, useEffect, useState } from 'react'
import { gql, useMutation } from 'urql'
import p from 'prop-types'
import FormDialog from '../dialogs/FormDialog'
import { DateTime } from 'luxon'
import { fieldErrors as getFieldErrors, nonFieldErrors } from '../util/errutil'
import useOverrideNotices from './useOverrideNotices'
import { OverrideDialogContext } from './ScheduleDetails'
import { variantDetails } from './ScheduleOverrideCreateDialog'
import ScheduleOverrideForm from './ScheduleOverrideForm'
import { cx } from '../ui'

const mutation = gql`
  mutation ($input: CreateUserOverrideInput!) {
    createUserOverride(input: $input) {
      id
    }
  }
`

export default function ScheduleOverrideDialog(props) {
  const { variantOptions = ['replace', 'remove', 'add', 'temp'] } = props

  const initialValue = {
    addUserID: '',
    removeUserID: '',
    start: DateTime.local().startOf('hour').toISO(),
    end: DateTime.local().startOf('hour').plus({ hours: 8 }).toISO(),
    ...(props?.defaultValue ?? {}),
  }

  const [step, setStep] = useState(variantOptions.length === 1 ? 1 : 0)
  const [value, setValue] = useState(initialValue)
  const [fieldErrors, setFieldErrors] = useState([])
  const [activeVariant, setActiveVariant] = useState(variantOptions[0])

  const { onNewTempSched } = useContext(OverrideDialogContext)

  const notices = useOverrideNotices(props.scheduleID, value)

  const [{ fetching, error }, commit] = useMutation(mutation)

  useEffect(() => {
    setFieldErrors(getFieldErrors(error))
  }, [error])

  const onNext = () => {
    if (activeVariant === 'temp') {
      onNewTempSched()
      props.onClose()
    } else {
      setValue(initialValue)
      setFieldErrors([])
      setStep(step + 1)
    }
  }

  return (
    <FormDialog
      onClose={props.onClose}
      title={
        step === 0
          ? variantDetails.choose.title
          : variantDetails[activeVariant].title
      }
      subTitle={
        step === 0
          ? variantDetails.choose.desc
          : variantDetails[activeVariant].desc
      }
      errors={nonFieldErrors(error)}
      notices={step === 0 ? [] : notices} // create and edit dialog
      loading={fetching}
      form={
        <React.Fragment>
          {/* Step 0: Choose override variant page */}
          {step === 0 && (
            <fieldset
              aria-label='Choose an override action'
              className='mb-1 border-0 p-0'
              required
            >
              <legend className='sr-only'>Choose an override action</legend>
              {variantOptions.map((variant) => (
                <div
                  key={variant}
                  className={cx('ga-radio-row', 'my-[.3rem]')}
                  data-cy={`variant.${variant}`}
                >
                  <input
                    id={`variant-${variant}`}
                    type='radio'
                    className='mt-1 h-4 w-4 shrink-0 border-line-strong'
                    name='variant'
                    checked={activeVariant === variant}
                    value={variant}
                    onChange={(e) => setActiveVariant(e.target.value)}
                  />
                  <label htmlFor={`variant-${variant}`} className='sr-only'>
                    {variantDetails[variant].name}
                  </label>
                  <span>
                    <span>{variantDetails[variant].name}</span>
                    <span className='ga-help block'>
                      {variantDetails[variant].helperText}
                    </span>
                  </span>
                </div>
              ))}
            </fieldset>
          )}
          {/* Step 1: Schedule override based on variant selected */}
          {step === 1 && (
            <ScheduleOverrideForm
              add={activeVariant !== 'remove'}
              remove={activeVariant !== 'add'}
              scheduleID={props.scheduleID}
              disabled={fetching}
              errors={fieldErrors}
              value={value}
              onChange={(newValue) => setValue(newValue)}
              removeUserReadOnly={props.removeUserReadOnly}
            />
          )}
        </React.Fragment>
      }
      onSubmit={() =>
        commit(
          {
            input: {
              ...value,
              scheduleID: props.scheduleID,
            },
          },
          { additionalTypenames: ['UserOverrideConnection', 'Schedule'] },
        ).then((result) => {
          if (!result.error) props.onClose()
        })
      }
      disableSubmit={step === 0}
      onNext={step < 1 ? onNext : undefined}
    />
  )
}

ScheduleOverrideDialog.propTypes = {
  scheduleID: p.string.isRequired,
  onClose: p.func,
  removeUserReadOnly: p.bool,
  defaultValue: p.shape({
    addUserID: p.string,
    removeUserID: p.string,
    start: p.string,
    end: p.string,
  }),
  variantOptions: p.arrayOf(p.string),
}
