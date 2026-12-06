import React, { useState } from 'react'
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Typography,
} from '../ui'
import { OpenInNew } from '../icons'
import { ConfigID } from '../../schema'
import AdminDialog from '../admin/AdminDialog'

type DevToolProps = {
  name: string
  desc: string

  config?: Partial<Record<ConfigID, string>>
  configDesc?: string

  url?: string
}

export default function LocalDev(): React.JSX.Element {
  const [updateConfig, setUpdateConfig] = useState<Partial<
    Record<ConfigID, string>
  > | null>(null)

  function DevTool(props: DevToolProps): React.JSX.Element {
    return (
      // One column on a phone, two from `sm` up.
      <div className='w-full p-2 sm:w-1/2'>
        <Card className='h-full'>
          <CardHeader title={props.name} />
          <CardContent>
            <Typography>{props.desc}</Typography>
          </CardContent>
          <CardActions>
            {props.config && (
              <Button
                size='small'
                title={props.configDesc}
                onClick={() => {
                  setUpdateConfig(props.config || null)
                }}
              >
                Update Config
              </Button>
            )}
            {props.url && (
              <Button
                endIcon={<OpenInNew className='h-4 w-4' />}
                href={props.url}
                size='small'
                target='_blank'
                variant='outlined'
              >
                Open
              </Button>
            )}
          </CardActions>
        </Card>
      </div>
    )
  }

  return (
    <React.Fragment>
      <div className='-mx-2 flex flex-wrap'>
        <DevTool
          name='Prometheus'
          desc='Prometheus UI for viewing app metrics.'
          url='http://localhost:9090/graph?g0.expr=go_memstats_alloc_bytes&g0.tab=0&g0.stacked=0&g0.show_exemplars=0&g0.range_input=1h'
        />

        <DevTool
          name='GraqphiQL'
          desc='UI for interacting with the GraphQL API.'
          url='/api/graphql/explore'
        />
        <DevTool
          name='OIDC'
          desc='Configure OIDC using the local test server.'
          config={{
            'OIDC.Enable': 'true',
            'OIDC.ClientID': 'test-client',
            'OIDC.ClientSecret': 'test-secret',
            'OIDC.IssuerURL': 'http://127.0.0.1:9998/oidc',
            'OIDC.UserInfoNamePath': 'preferred_username',
          }}
        />
        <DevTool
          name='pprof'
          desc='Debug and profile the running server.'
          url='http://localhost:6060/debug/pprof/'
        />
      </div>

      {updateConfig && (
        <AdminDialog
          value={updateConfig}
          onClose={() => setUpdateConfig(null)}
        />
      )}
    </React.Fragment>
  )
}
