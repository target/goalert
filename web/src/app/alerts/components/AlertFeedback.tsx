import React, { useState, useEffect } from 'react'
import { useQuery, useMutation, gql } from 'urql'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  Checkbox,
  TextField,
  Typography,
  isTextFieldEvent,
} from '../../ui'
import CardActions from '../../details/CardActions'

const query = gql`
  query AlertFeedbackQuery($id: Int!) {
    alert(id: $id) {
      id
      noiseReason
    }
  }
`

export const mutation = gql`
  mutation SetAlertNoiseReasonMutation($input: SetAlertNoiseReasonInput!) {
    setAlertNoiseReason(input: $input)
  }
`

interface AlertFeedbackProps {
  alertID: number
  alertIDs?: Array<number>
}

export const options = ['False positive', 'Not actionable', 'Poor details']

export default function AlertFeedback(
  props: AlertFeedbackProps,
): React.JSX.Element {
  const { alertID } = props

  const [{ data }] = useQuery({
    query,
    variables: {
      id: alertID,
    },
  })

  const dataNoiseReason = data?.alert?.noiseReason ?? ''

  const getDefaults = (): [Array<string>, string] => {
    const vals = dataNoiseReason !== '' ? dataNoiseReason.split('|') : []
    let defaultValue: Array<string> = []
    let defaultOther = ''
    vals.forEach((val: string) => {
      if (!options.includes(val)) {
        defaultOther = val
      } else {
        defaultValue = [...defaultValue, val]
      }
    })

    return [defaultValue, defaultOther]
  }

  const defaults = getDefaults()
  const [noiseReasons, setNoiseReasons] = useState<Array<string>>(defaults[0])
  const [other, setOther] = useState(defaults[1])
  const [otherChecked, setOtherChecked] = useState(Boolean(defaults[1]))
  const [mutationStatus, commit] = useMutation(mutation)
  const { error } = mutationStatus

  useEffect(() => {
    const v = getDefaults()
    setNoiseReasons(v[0])
    setOther(v[1])
    setOtherChecked(Boolean(v[1]))
  }, [dataNoiseReason])

  function handleSubmit(): void {
    let n = noiseReasons.slice()
    if (other !== '' && otherChecked) n = [...n, other]
    commit({
      input: {
        alertID,
        noiseReason: n.join('|'),
      },
    })
  }

  function handleCheck(
    e: React.ChangeEvent<HTMLInputElement>,
    noiseReason: string,
  ): void {
    if (e.target.checked) {
      setNoiseReasons([...noiseReasons, noiseReason])
    } else {
      setNoiseReasons(noiseReasons.filter((n) => n !== noiseReason))
    }
  }

  return (
    <Card>
      <CardHeader title='Is this alert noise?' component='h3' />
      <CardContent className='pt-0'>
        <div className='flex flex-col'>
          {options.map((option) => (
            <Checkbox
              key={option}
              label={option}
              data-cy={option}
              checked={noiseReasons.includes(option)}
              onChange={(e): void => handleCheck(e, option)}
            />
          ))}

          <div className='flex items-center gap-3'>
            <Checkbox
              checked={otherChecked}
              onChange={(e): void => {
                setOtherChecked(e.target.checked)
                if (!e.target.checked) {
                  setOther('')
                }
              }}
            />
            <TextField
              fullWidth
              size='small'
              value={other}
              placeholder='Other (please specify)'
              onFocus={(): void => setOtherChecked(true)}
              onChange={(event): void =>
                setOther(isTextFieldEvent(event) ? event.target.value : event)
              }
            />
          </div>
        </div>
        {error?.message && (
          <Typography color='error' className='pt-2'>
            {error?.message}
          </Typography>
        )}
      </CardContent>
      <CardActions
        primaryActions={[
          <Button
            aria-label='Submit noise reasons'
            key='submit'
            variant='contained'
            onClick={handleSubmit}
            disabled={!noiseReasons.length && !other}
          >
            Submit
          </Button>,
        ]}
      />
    </Card>
  )
}
