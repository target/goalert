import React, { useState, useEffect } from 'react'
import { Button, Grid, StepIcon, Typography } from '../../ui'
import { OpenInNew } from '../../icons'
import _ from 'lodash'
import { useCreateAlerts } from './useCreateAlerts'
import { fieldErrors } from '../../util/errutil'
import FormDialog from '../../dialogs/FormDialog'
import { CreateAlertForm } from './StepContent/CreateAlertForm'
import { CreateAlertReview } from './StepContent/CreateAlertReview'
import AppLink from '../../util/AppLink'

export interface Value {
  summary: string
  details: string
  serviceIDs: string[]
}

const pluralize = (num: number): string => (num !== 1 ? 's' : '')

/**
 * The step indicator shown under the dialog's title.
 *
 * MUI's `Stepper`/`Step`/`StepLabel` trio becomes a single ordered list: the
 * current step gets `aria-current='step'` and a numbered marker, earlier ones a
 * tick, later ones an empty marker. Nothing is clickable — MUI's `StepLabel`
 * only offered that behind `optional`/`onClick` props this dialog never used.
 */
function StepIndicator(props: {
  titles: string[]
  activeStep: number
}): React.JSX.Element {
  return (
    <ol
      aria-label='Create alert steps'
      className='flex flex-wrap items-center gap-3'
    >
      {props.titles.map((title, idx) => {
        const done = idx < props.activeStep
        const active = idx === props.activeStep

        return (
          <li
            key={title}
            aria-current={active ? 'step' : undefined}
            className={
              'flex items-center gap-2 text-sm' +
              (active ? ' font-semibold text-ink' : ' text-ink-soft')
            }
          >
            <StepIcon icon={idx + 1} completed={done} />
            <span>{title}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function CreateAlertDialog(props: {
  onClose: () => void
  serviceID?: string
  onlyIDs?: string[]
}): React.JSX.Element {
  const [step, setStep] = useState(0)
  const serviceID = props.serviceID

  const [value, setValue] = useState<Value>({
    summary: '',
    details: '',
    serviceIDs: serviceID ? [serviceID] : [],
  })
  const [mutate, { data, loading, error }, getSvcID] = useCreateAlerts(value)

  const fieldErrs = fieldErrors(error)
  const hasValidationError = fieldErrs.some((e) =>
    ['summary', 'details'].includes(e.field),
  )

  useEffect(() => {
    if (hasValidationError) {
      setStep(0)
    }
  }, [hasValidationError])

  const hasCompleted = Boolean(data) && !hasValidationError
  const currentStep = loading ? 2 : step

  const stepTitles = serviceID
    ? ['Alert Info', 'Confirm']
    : ['Alert Info', 'Service Selection', 'Confirm']

  const onNext = (): void => {
    if (currentStep === 0 && serviceID) {
      setStep(currentStep + 2)
    } else if (currentStep < 2) {
      setStep(currentStep + 1)
    }
  }

  let review, reviewTitle
  if (hasCompleted) {
    const createdAlertIDs = _.chain(data)
      .values()
      .filter()
      .map((a) => a.id)
      .value()

    const failedServices = fieldErrors(error).map((e) => ({
      id: getSvcID(e.path ? e.path[1] : ''),
      message: e.message,
    }))

    const failMessage = failedServices.length
      ? `(${failedServices.length} failed)`
      : ''

    const titleMessage = `Successfully created ${
      createdAlertIDs.length
    } alert${pluralize(createdAlertIDs.length)} ${failMessage}`

    reviewTitle = (
      <Grid container>
        <Grid item xs={12} className='flex-grow'>
          <Typography>{titleMessage}</Typography>
        </Grid>
        <AppLink
          className='ml-auto inline-flex items-center gap-1'
          to={`/alerts?allServices=1&filter=all&search=${encodeURIComponent(
            value.summary,
          )}`}
          newTab
        >
          <Button variant='contained' size='small' endIcon={<OpenInNew />}>
            Monitor Alerts
          </Button>
        </AppLink>
      </Grid>
    )

    review = (
      <CreateAlertReview
        createdAlertIDs={createdAlertIDs}
        failedServices={failedServices}
      />
    )
  }

  return (
    <FormDialog
      title='Create New Alert'
      alert={hasCompleted}
      primaryActionLabel={hasCompleted ? 'Done' : null}
      onClose={props.onClose}
      loading={loading}
      subTitle={
        reviewTitle || (
          <StepIndicator titles={stepTitles} activeStep={currentStep} />
        )
      }
      form={
        review || (
          <CreateAlertForm
            activeStep={currentStep}
            value={value}
            onChange={(newValue: Value): void => setValue(newValue)}
            disabled={loading}
            errors={fieldErrors(error)}
            onlyIDs={props.onlyIDs}
          />
        )
      }
      onSubmit={(): void => {
        if (hasCompleted) {
          props.onClose()
        } else {
          mutate()
        }
      }}
      disableNext={currentStep === 2}
      onNext={onNext}
      onBack={currentStep > 0 ? (): void => setStep(currentStep - 1) : null}
    />
  )
}
