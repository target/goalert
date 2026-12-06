import React, { useState } from 'react'
import { useQuery, gql } from 'urql'
import { Button, Card, Chip, Divider, TextField, Typography, cx } from '../ui'
import { ExpandMore } from '../icons'
import _, { startCase, isEmpty, uniq, chain } from 'lodash'
import AdminSection from './AdminSection'
import AdminDialog from './AdminDialog'
import { Form } from '../forms'
import CopyText from '../util/CopyText'
import Spinner from '../loading/components/Spinner'
import { GenericError } from '../error-pages'
import { ConfigValue, ConfigHint } from '../../schema'

const query = gql`
  query getConfig {
    config(all: true) {
      id
      description
      password
      type
      value
      deprecated
    }
    configHints {
      id
      value
    }
  }
`

interface ConfigValues {
  [id: string]: string
}

function formatHeading(s = ''): string {
  return startCase(s)
    .replace(/\bTwo Way\b/, 'Two-Way')
    .replace('Enable V 1 Graph QL', 'Enable V1 GraphQL')
    .replace('Git Hub', 'GitHub')
    .replace(/R Ls\b/, 'RLs') // fix usages of `URLs`
}

/**
 * A collapsible section of config values.
 *
 * Replaces MUI's `Accordion`/`AccordionSummary`/`AccordionDetails`: the summary
 * is a real `<button>` (so it is a 44px tap target and keyboard-operable), and
 * the panel is a plain div toggled by the `Collapse`-less `hidden` class.
 */
function ConfigAccordion(props: {
  groupID: string
  expanded: boolean
  changeCount: number
  heading: string
  status: string
  onToggle: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const { groupID, expanded, changeCount, heading, status } = props
  const panelID = `accordion-sect-${groupID}`

  return (
    <Card className='mb-2'>
      <button
        type='button'
        id={`accordion-${groupID}`}
        aria-expanded={expanded}
        aria-controls={panelID}
        onClick={props.onToggle}
        className='ga-row w-full cursor-pointer text-left'
      >
        <Typography component='h2' variant='subtitle1' className='shrink-0'>
          {heading}
        </Typography>
        <Typography className='min-w-0 flex-1 truncate text-sm text-ink-soft'>
          {status}
        </Typography>
        {changeCount > 0 && (
          <Chip
            size='small'
            color='warning'
            label={`${changeCount} unsaved change${
              changeCount === 1 ? '' : 's'
            }`}
          />
        )}
        <ExpandMore
          aria-hidden
          className={cx(
            'shrink-0 transition-transform',
            expanded && 'rotate-180',
          )}
        />
      </button>
      <div id={panelID} role='region' hidden={!expanded}>
        <Divider />
        {props.children}
      </div>
    </Card>
  )
}

export default function AdminConfig(): React.JSX.Element {
  const [confirm, setConfirm] = useState(false)
  const [values, setValues] = useState({})
  const [section, setSection] = useState(false as false | string)

  const [{ data, fetching, error }] = useQuery({ query })

  if (error) {
    return <GenericError error={error.message} />
  }

  if (fetching && !data) {
    return <Spinner />
  }

  const configValues: ConfigValue[] = data.config

  const updateValue = (id: string, value: null | string): void => {
    const newVal: ConfigValues = { ...values }

    if (value === null) {
      delete newVal[id]
    } else {
      newVal[id] = value
    }

    setValues(newVal)
  }

  const groups = uniq(
    configValues.map((f: ConfigValue) => f.id.split('.')[0]),
  ) as string[]

  const hintGroups = chain(data.configHints)
    .groupBy((f: ConfigHint) => f.id.split('.')[0])
    .value()

  const hintName = (id: string): string => startCase(id.split('.')[1])

  const handleExpandChange =
    (id: string): (() => void) =>
    () =>
      setSection(id === section ? false : id)

  const hasEnable = (sectionID: string): boolean =>
    configValues.some((v) => v.id === sectionID + '.Enable')

  const isEnabled = (sectionID: string): boolean =>
    configValues.find((v) => v.id === sectionID + '.Enable')?.value === 'true'

  const changeCount = (id: string): number =>
    _.keys(values).filter((key) => key.startsWith(id + '.')).length

  return (
    <div className='flex w-full min-w-0 flex-col gap-2'>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          data-cy='reset'
          variant='outlined'
          disabled={isEmpty(values)}
          onClick={(): void => setValues({})}
        >
          Reset
        </Button>
        <Button
          data-cy='save'
          variant='outlined'
          disabled={isEmpty(values)}
          onClick={(): void => setConfirm(true)}
        >
          Save
        </Button>
      </div>

      {confirm && (
        <AdminDialog
          value={values}
          onClose={() => setConfirm(false)}
          onComplete={() => {
            setValues({})
            setConfirm(false)
          }}
        />
      )}

      {groups.map((groupID: string, index: number) => (
        <ConfigAccordion
          key={groupID}
          groupID={groupID}
          expanded={section === groupID}
          changeCount={changeCount(groupID)}
          heading={formatHeading(groupID)}
          status={
            hasEnable(groupID)
              ? isEnabled(groupID)
                ? 'Enabled'
                : 'Disabled'
              : ''
          }
          onToggle={handleExpandChange(groupID)}
        >
          <Form className='w-full'>
            <AdminSection
              value={values}
              onChange={(id: string, value: null | string) =>
                updateValue(id, value)
              }
              fields={configValues
                .filter(
                  (f: ConfigValue) => f.id.split('.')[0] === groups[index],
                )
                .map((f: ConfigValue) => ({
                  id: f.id,
                  label: formatHeading(_.last(f.id.split('.'))),
                  description: f.description,
                  password: f.password,
                  type: f.type,
                  value: f.value,
                  deprecated: f.deprecated,
                }))}
            />
          </Form>
          {hintGroups[groupID] &&
            hintGroups[groupID].map((h: ConfigHint) => (
              <TextField
                key={h.id}
                label={hintName(h.id)}
                value={h.value}
                fullWidth
                endAdornment={
                  <CopyText value={h.value} placement='left' asURL />
                }
              />
            ))}
        </ConfigAccordion>
      ))}
    </div>
  )
}
