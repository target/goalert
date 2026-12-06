import React from 'react'
import {
  FormControl,
  FormControlLabel,
  FormLabel,
  Grid,
  Radio,
  RadioGroup,
  StepIcon,
  TextField,
  Typography,
} from '../ui'
import { FormContainer, FormField } from '../forms'
import WizardScheduleForm from './WizardScheduleForm'
import * as _ from 'lodash'
import { useIsWidthDown } from '../util/useWidth'
import MaterialSelect from '../selection/MaterialSelect'
import { useFeatures } from '../util/RequireConfig'
import { RotationType } from '../../schema'

export interface WizardFormRotation {
  startDate?: string
  favorite?: boolean
  type?: RotationType | 'never'
  enable?: string
  users?: string[]
  timeZone?: string | null
}

export interface WizardFormSchedule {
  timeZone: string | null
  enable?: string
  users: string[]
  rotation: WizardFormRotation
  followTheSunRotation: WizardFormRotation
}

export interface WizardFormValue {
  teamName: string
  primarySchedule: WizardFormSchedule
  secondarySchedule: WizardFormSchedule
  delayMinutes: number
  repeat: string
  key: {
    label: string
    value: string
  } | null
}

interface WizardFormProps {
  onChange: (value: WizardFormValue) => void
  value: WizardFormValue
  errors: Error[]
}

/**
 * A numbered step marker beside its section heading.
 *
 * MUI's `Step`/`Stepper` pair laid these out as a grid row: the marker is an
 * auto-width cell and the heading takes the remaining columns. The marker and
 * heading are emitted as two grid items here (so the fields below can be
 * indented past the marker) and are used as `<StepHeading step='1' text=... />`
 * inside the `<Grid container>`.
 */
function StepHeading(props: {
  step: string
  text: string
}): React.ReactElement {
  const { step, text } = props

  return (
    <React.Fragment>
      <div className='flex items-center'>
        <StepIcon icon={step} />
      </div>
      <div className='w-10/12 px-2'>
        <Typography component='h2' variant='h6'>
          {text}
        </Typography>
      </div>
    </React.Fragment>
  )
}

export default function WizardForm(props: WizardFormProps): React.JSX.Element {
  const { onChange, value } = props
  const fullScreen = useIsWidthDown('md')

  const keyTypes = useFeatures().integrationKeyTypes

  const handleSecondaryScheduleToggle = (
    e: React.ChangeEvent<HTMLInputElement>,
  ): void => {
    const newVal = _.cloneDeep(value)
    newVal.secondarySchedule.enable = e.target.value
    onChange(newVal)
  }

  const getDelayLabel = (): string => {
    if (value.secondarySchedule.enable === 'yes') {
      return 'How long would you like to wait until escalating to your secondary schedule (in minutes)?'
    }
    return 'How long would you like to wait until alerting your primary schedule again (in minutes)?'
  }

  return (
    <FormContainer optionalLabels {...props}>
      <Grid container spacing={2}>
        <StepHeading step='1' text='Team Details' />
        <Grid item xs={12} className='ml-2.5'>
          <FormField
            component={TextField}
            name='teamName'
            errorName='newEscalationPolicy.name'
            label={`What is your team's name?`}
            formLabel
            fullWidth={fullScreen}
            required
          />
        </Grid>
        <StepHeading step='2' text='Primary Schedule' />
        <WizardScheduleForm onChange={onChange} value={value} />
        <StepHeading step='3' text='Secondary Schedule' />
        <Grid item xs={12} className='ml-2.5'>
          <FormControl>
            <FormLabel>
              Will your team need a <b>secondary</b> schedule to escalate to?
            </FormLabel>
            <RadioGroup
              aria-label='Create Secondary Schedule'
              name='secondary'
              row
              value={value.secondarySchedule.enable}
              onChange={handleSecondaryScheduleToggle}
            >
              <FormControlLabel
                data-cy='secondary.yes'
                value='yes'
                control={<Radio />}
                label='Yes'
              />
              <FormControlLabel
                data-cy='secondary.no'
                value='no'
                control={<Radio />}
                label='No'
              />
            </RadioGroup>
          </FormControl>
        </Grid>
        {value.secondarySchedule.enable === 'yes' && (
          <WizardScheduleForm onChange={onChange} value={value} secondary />
        )}
        <StepHeading step='4' text='Escalation Policy' />
        <Grid item xs={12} className='ml-2.5'>
          <FormField
            component={TextField}
            name='delayMinutes'
            errorName='newEscalationPolicy.steps0.delayMinutes'
            label={getDelayLabel()}
            formLabel
            fullWidth={fullScreen}
            required
            type='number'
            placeholder='15'
            min={1}
            max={9000}
          />
        </Grid>
        <Grid item xs={12} className='ml-2.5'>
          <FormField
            component={TextField}
            name='repeat'
            errorName='newEscalationPolicy.repeat'
            label='How many times would you like to repeat alerting your team?'
            formLabel
            fullWidth={fullScreen}
            required
            type='number'
            placeholder='3'
            mapOnChangeValue={(value) => value.toString()}
            min={0}
            max={5}
          />
        </Grid>
        <StepHeading step='5' text='Service' />
        <Grid item xs={12} className='ml-2.5'>
          <FormField
            component={MaterialSelect}
            name='key'
            label='How would you like to connect your application with GoAlert?'
            formLabel
            fullWidth={fullScreen}
            required
            options={keyTypes.map((k) => ({
              label: k.name,
              value: k.id,
            }))}
          />
        </Grid>
      </Grid>
    </FormContainer>
  )
}
