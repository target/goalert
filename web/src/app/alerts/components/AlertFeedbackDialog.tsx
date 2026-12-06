import React, { useState, useContext } from 'react'
import { useMutation, gql } from 'urql'
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  isTextFieldEvent,
} from '../../ui'
import { options } from './AlertFeedback'
import { NotificationContext } from '../../main/SnackbarNotification'

const updateMutation = gql`
  mutation UpdateAlertsMutation($input: UpdateAlertsInput!) {
    updateAlerts(input: $input) {
      status
      id
    }
  }
`

interface AlertFeedbackDialogProps {
  open: boolean
  onClose: () => void
  alertIDs: Array<string>
}

export default function AlertFeedbackDialog(
  props: AlertFeedbackDialogProps,
): React.JSX.Element {
  const { alertIDs, open, onClose } = props

  const [noiseReasons, setNoiseReasons] = useState<Array<string>>([])
  const [other, setOther] = useState('')
  const [otherChecked, setOtherChecked] = useState(false)
  const [mutationStatus, commit] = useMutation(updateMutation)
  const { error } = mutationStatus

  const { setNotification } = useContext(NotificationContext)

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

  function handleSubmit(): void {
    let n = noiseReasons.slice()
    if (other !== '' && otherChecked) n = [...n, other]
    commit({
      input: {
        alertIDs,
        noiseReason: n.join('|'),
      },
    }).then((result) => {
      const numUpdated = result.data.updateAlerts.length
      const count = alertIDs.length

      const msg = `${numUpdated} of ${count} alert${
        count === 1 ? '' : 's'
      } updated`

      setNotification({
        message: msg,
        severity: 'info',
      })

      onClose()
    })
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle data-cy='dialog-title'>
        Mark the Following Alerts as Noise
      </DialogTitle>
      <DialogContent>
        <Typography className='pb-1'>Alerts: {alertIDs.join(', ')}</Typography>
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
      </DialogContent>
      <DialogActions>
        <Button
          aria-label='Submit noise reasons'
          variant='contained'
          onClick={handleSubmit}
          disabled={!noiseReasons.length && !other}
        >
          Submit
        </Button>
      </DialogActions>
    </Dialog>
  )
}
