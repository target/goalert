import React from 'react'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Typography,
} from '../ui'
import { ExpandMore } from '../icons'
import { gql, useMutation } from 'urql'
import Markdown from '../util/Markdown'
import KeyRotation from './KeyRotation.md'
import FormDialog from '../dialogs/FormDialog'
import { useErrorConsumer } from '../util/ErrorConsumer'

const reEncryptMut = gql`
  mutation {
    reEncryptKeyringsAndConfig
  }
`

type ReEncryptDataProps = {
  onClose: () => void
}

function ReEncryptData(props: ReEncryptDataProps): React.ReactNode {
  const [status, commit] = useMutation(reEncryptMut)
  const errs = useErrorConsumer(status.error)

  return (
    <FormDialog
      title='Re-Encrypt all data?'
      subTitle='This will re-encrypt all keyrings and configuration data with the latest encryption key and is not reversible.'
      onClose={props.onClose}
      onSubmit={() =>
        commit().then((res) => {
          if (res.error) return

          props.onClose()
        })
      }
      primaryActionLabel='Confirm'
      loading={status.fetching}
      errors={errs.remainingLegacy()}
    />
  )
}

type AdminMaintToolProps = {
  name: string
  desc: string
  guide: string
  children: React.ReactNode
}

/** One maintenance card, with an optional collapsible "Guide" panel. */
function AdminMaintTool(props: AdminMaintToolProps): React.ReactNode {
  const [guideOpen, setGuideOpen] = React.useState(false)

  return (
    <div className='w-full min-w-0 md:w-1/2 xl:w-1/3'>
      <Card>
        <CardHeader title={props.name} />
        <CardContent>
          <Typography>{props.desc}</Typography>
          {props.guide && (
            <div className='mt-2'>
              <button
                type='button'
                id='panel-header'
                aria-expanded={guideOpen}
                aria-controls='panel-content'
                onClick={(): void => setGuideOpen(!guideOpen)}
                className='ga-row w-full cursor-pointer text-left'
              >
                <Typography component='div'>Guide</Typography>
                <ExpandMore
                  aria-hidden
                  className={
                    guideOpen
                      ? 'shrink-0 rotate-180 transition-transform'
                      : 'shrink-0 transition-transform'
                  }
                />
              </button>
              <div id='panel-content' hidden={!guideOpen}>
                <Typography component='div'>
                  <Markdown value={props.guide} />
                </Typography>
              </div>
            </div>
          )}
        </CardContent>
        <CardActions>{props.children}</CardActions>
      </Card>
    </div>
  )
}

export default function AdminMaint(): React.JSX.Element {
  const [reEncryptOpen, setReEncryptOpen] = React.useState(false)
  return (
    <div className='flex w-full min-w-0 flex-wrap gap-2'>
      <AdminMaintTool
        name='Encryption Key Rotation'
        desc='Keyrings and configuration are encryped at-rest, you may wish to rotate the encryption key periodically.'
        guide={KeyRotation}
      >
        <Button
          size='small'
          onClick={(): void => {
            setReEncryptOpen(true)
          }}
        >
          Re-Encrypt Data
        </Button>
        {reEncryptOpen && (
          <ReEncryptData onClose={(): void => setReEncryptOpen(false)} />
        )}
      </AdminMaintTool>
    </div>
  )
}
