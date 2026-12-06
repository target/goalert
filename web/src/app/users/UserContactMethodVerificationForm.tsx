import React, { useEffect } from 'react'
import { useMutation, gql } from 'urql'
import LoadingButton from '../loading/components/LoadingButton'
import { FormContainer, FormField } from '../forms'
import { Grid, TextField } from '../ui'

/*
 * Triggers sending a verification code to the specified cm
 * when the dialog is first opened
 */
const sendVerificationCodeMutation = gql`
  mutation sendContactMethodVerification(
    $input: SendContactMethodVerificationInput!
  ) {
    sendContactMethodVerification(input: $input)
  }
`

interface UserContactMethodVerificationFormProps {
  contactMethodID: string
  disabled: boolean
  errors?: Error[]
  onChange: (value: { code: string }) => void
  setSendError: (err: string) => void
  value: {
    code: string
  }
}

export default function UserContactMethodVerificationForm(
  props: UserContactMethodVerificationFormProps,
): React.ReactNode {
  const [sendCodeStatus, sendCode] = useMutation(sendVerificationCodeMutation)

  function sendAndCatch(): void {
    // Clear error on new actions.
    props.setSendError('')
    sendCode({
      input: {
        contactMethodID: props.contactMethodID,
      },
    }).catch((err) => props.setSendError(err.message))
  }

  // Attempt to send a code on load, but it's ok if it fails.
  //
  // We only want to display an error in response to a user action.
  useEffect(() => {
    sendCode({
      input: {
        contactMethodID: props.contactMethodID,
      },
    }).catch(() => {})
  }, [])

  return (
    <FormContainer optionalLabels {...props}>
      <Grid container spacing={2} alignItems='end'>
        {/*
         * The button stays on the field's row: `items-end` lines its box up
         * with the input, and the field takes the remaining width.
         */}
        <Grid item className='w-auto shrink-0 basis-auto'>
          <LoadingButton
            loading={sendCodeStatus.fetching}
            disabled={props.disabled}
            buttonText='Resend Code'
            noSubmit
            onClick={(): void => sendAndCatch()}
          />
        </Grid>
        <Grid item className='grow basis-0'>
          <FormField
            fullWidth
            name='code'
            label='Verification Code'
            required
            component={TextField}
            type='number'
            step='1'
            mapOnChangeValue={(value: number): string => value.toString()}
          />
        </Grid>
      </Grid>
    </FormContainer>
  )
}
