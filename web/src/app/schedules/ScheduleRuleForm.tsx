import React, { ReactNode } from 'react'
import { FormContainer, FormField } from '../forms'
import { cx, Checkbox, Grid, IconButton, Typography } from '../ui'
import { UserSelect, RotationSelect } from '../selection'
import { startCase } from 'lodash'
import { Add, Trash } from '../icons'
import { ISOTimePicker } from '../util/ISOPickers'
import { DateTime } from 'luxon'
import { useScheduleTZ } from './useScheduleTZ'
import { fmtLocal } from '../util/timeFormat'
import { TargetType } from '../../schema'
import { FieldError } from '../util/errutil'

const days = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

interface WeekdayFilterProps {
  /** The boolean `weekdayFilter` array held by the form container. */
  value: boolean[]
  name: string
  disabled?: boolean
  'aria-label'?: string
  onChange: (
    event: React.ChangeEvent<HTMLInputElement>,
    name: string,
  ) => unknown
}

/**
 * Renders a `weekdayFilter` as a comma-joined list of selected days, used as
 * the value of the sub-`md` "Days" select (a native `<select multiple>` shows
 * the selected `<option>`s, but this keeps the field readable when the value
 * is echoed elsewhere).
 */
function selectedDays(filter: boolean[]): string[] {
  return days.filter((day, idx) => filter[idx])
}

/**
 * The sub-`md` "Days" control: one multi-select column instead of seven
 * per-day checkboxes.
 *
 * Structured as `<input>` + a sibling `<div>` trigger with `<li>` options in a
 * popover, matching the shape the Cypress spec drives
 * (`input[name="rules[0].weekdayFilter"]` → `.siblings('div').click()` →
 * `li` containing the day name). The `<input>` carries the field's name so the
 * native form semantics — including `required` validation — survive.
 */
function WeekdayFilter(props: WeekdayFilterProps): React.ReactElement {
  const { value, onChange, name, disabled, 'aria-label': ariaLabel } = props
  const [open, setOpen] = React.useState(false)
  const wrapper = React.useRef<HTMLSpanElement>(null)

  const selected = Array.isArray(value) ? value : days.map((): boolean => true)

  // Click-outside closes the popover; Escape does too.
  React.useEffect(() => {
    if (!open) return undefined

    const onDocClick = (event: MouseEvent): void => {
      if (wrapper.current && !wrapper.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const summary = selectedDays(selected).join(', ')

  const toggle = (day: string, checked: boolean): void => {
    const next = days.map((d, idx) => (d === day ? checked : selected[idx]))
    onChange(
      {
        target: { name, value: next },
      } as unknown as React.ChangeEvent<HTMLInputElement>,
      name,
    )
  }

  return (
    <span className='relative block' ref={wrapper}>
      {/* The form container reads `event.target.name`/`.value`. */}
      <input
        type='hidden'
        name={name}
        value={selectedDays(selected).join(',')}
      />

      <span
        role='button'
        tabIndex={disabled ? -1 : 0}
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cx(
          'ga-input flex min-h-11 cursor-pointer items-center justify-between gap-2 text-left',
          disabled && 'cursor-not-allowed opacity-50',
        )}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setOpen((o) => !o)
          }
        }}
      >
        <span className={summary ? '' : 'text-ink-faint'}>
          {summary || 'Select days'}
        </span>
        <span aria-hidden className='shrink-0 text-ink-faint'>
          ▾
        </span>
      </span>

      {open && (
        <ul
          aria-label={ariaLabel}
          className='absolute right-0 left-0 z-40 mt-1 max-h-64 overflow-y-auto rounded-lg border border-line-strong bg-surface py-1 shadow-lg'
          role='listbox'
        >
          {days.map((day, dayIdx) => (
            <li key={day} role='none'>
              <label className='ga-radio-row'>
                <input
                  type='checkbox'
                  checked={selected[dayIdx]}
                  disabled={disabled}
                  onChange={(event) => toggle(day, event.target.checked)}
                />
                <span>{day}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}

export type ScheduleRuleFormValue = {
  targetID: string
  rules: {
    start: string
    end: string
    weekdayFilter: boolean[]
  }[]
}

interface ScheduleRuleFormProps {
  targetType: TargetType
  targetDisabled?: boolean // can't change target when editing
  disabled?: boolean

  scheduleID: string
  value: ScheduleRuleFormValue
  onChange: (value: ScheduleRuleFormValue) => void
  errors?: FieldError[]
}

export default function ScheduleRuleForm(
  props: ScheduleRuleFormProps,
): ReactNode {
  const {
    value,
    scheduleID,
    onChange,
    disabled,
    targetDisabled,
    targetType,
    ...formProps
  } = props
  const { zone, isLocalZone } = useScheduleTZ(scheduleID)

  // Keeps the row height stable when the schedule timezone is not the local
  // one, so the local-time hints do not shift the fields below.
  const Spacer = (): ReactNode =>
    isLocalZone ? null : <span className='mt-1 block text-xs'>&nbsp;</span>

  function renderRuleField(idx: number): ReactNode {
    return (
      <tr key={idx}>
        <td className='ga-rule-cell min-w-[6em] pr-4'>
          <FormField
            fullWidth
            noError
            component={ISOTimePicker}
            required
            label=''
            name={`rules[${idx}].start`}
            disabled={!zone || disabled}
            timeZone={zone}
            hint={isLocalZone ? '' : fmtLocal(value.rules[idx].start)}
          />
        </td>
        <td className='ga-rule-cell min-w-[6em] pr-4'>
          <FormField
            fullWidth
            noError
            component={ISOTimePicker}
            required
            label=''
            name={`rules[${idx}].end`}
            disabled={!zone || disabled}
            timeZone={zone}
            hint={isLocalZone ? '' : fmtLocal(value.rules[idx].end)}
          />
        </td>

        {/*
         * Below `md` the seven day columns are replaced by one "Days"
         * multi-select; both stay in the DOM and pick a breakpoint with the
         * responsive `md:hidden` / `hidden md:table-cell` pair.
         */}
        {days.map((day, dayIdx) => (
          <td
            className='ga-rule-cell hidden px-0 text-center md:table-cell'
            key={day}
          >
            <FormField
              noError
              component={Checkbox}
              checkbox
              disabled={disabled}
              fieldName={`rules[${idx}].weekdayFilter[${dayIdx}]`}
              name={day}
            />
            <Spacer />
          </td>
        ))}
        <td className='ga-rule-cell pr-4 md:hidden'>
          <FormField
            fullWidth
            component={WeekdayFilter}
            noError
            required
            disabled={disabled}
            aria-label='Weekday Filter'
            name={`rules[${idx}].weekdayFilter`}
          />
          <Spacer />
        </td>

        <td className='ga-rule-cell w-12'>
          {props.value.rules.length > 1 && (
            <IconButton
              aria-label='Delete rule'
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...value,
                  rules: value.rules.filter((r, i) => i !== idx),
                })
              }
            >
              <Trash />
            </IconButton>
          )}
          <Spacer />
        </td>
      </tr>
    )
  }

  return (
    <FormContainer
      {...formProps}
      value={value}
      onChange={onChange}
      optionalLabels
    >
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <FormField
            fullWidth
            required
            component={targetType === 'user' ? UserSelect : RotationSelect}
            label={startCase(targetType)}
            disabled={disabled || targetDisabled}
            name='targetID'
          />
        </Grid>
        <Grid item xs={12}>
          <Typography color='textSecondary' className='italic'>
            Times shown in schedule timezone ({zone || '...'})
          </Typography>
        </Grid>
        <Grid item xs={12} className='!pt-0'>
          <table data-cy='target-rules' className='ga-rule-table'>
            <thead>
              <tr>
                <th className='ga-rule-cell min-w-[6em] pr-4 text-left font-medium text-ink-soft'>
                  Start
                </th>
                <th className='ga-rule-cell min-w-[6em] pr-4 text-left font-medium text-ink-soft'>
                  End
                </th>
                {days.map((d) => (
                  <th
                    className='ga-rule-cell hidden text-center font-medium text-ink-soft md:table-cell'
                    key={d}
                  >
                    {d.slice(0, 3)}
                  </th>
                ))}
                <th className='ga-rule-cell pr-4 text-left font-medium text-ink-soft md:hidden'>
                  Days
                </th>
                <th className='ga-rule-cell w-12'>
                  <IconButton
                    aria-label='Add rule'
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...value,
                        rules: value.rules.concat({
                          start: DateTime.local()
                            .startOf('day')
                            .toUTC()
                            .toISO(),
                          end: DateTime.local()
                            .plus({ day: 1 })
                            .startOf('day')
                            .toUTC()
                            .toISO(),
                          weekdayFilter: Array(days.length).fill(true),
                        }),
                      })
                    }
                  >
                    <Add />
                  </IconButton>
                </th>
              </tr>
            </thead>
            <tbody>
              {props.value.rules.map((r, idx) => renderRuleField(idx))}
            </tbody>
          </table>
        </Grid>
      </Grid>
    </FormContainer>
  )
}
