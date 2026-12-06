import React, { useEffect } from 'react'
import Markdown from '../util/Markdown'
import { useConfigValue } from '../util/RequireConfig'
import { pathPrefix } from '../env'
import { Card, CardContent } from '../ui'

import integrationKeys from './sections/IntegrationKeys.md'
import webhooks from './sections/Webhooks.md'

export default function Documentation(): React.JSX.Element {
  const [publicURL, webhookEnabled] = useConfigValue(
    'General.PublicURL',
    'Webhook.Enable',
  )

  // NOTE list markdown documents here
  let markdownDocs = [{ doc: integrationKeys, id: 'integration-keys' }]
  if (webhookEnabled) {
    markdownDocs.push({ doc: webhooks, id: 'webhooks' })
  }

  markdownDocs = markdownDocs.map((md) => ({
    id: md.id,
    doc: md.doc.replaceAll(
      'https://<example.goalert.me>',
      publicURL || `${window.location.origin}${pathPrefix}`,
    ),
  }))

  // useEffect to ensure that the page scrolls to the correct section after rendering
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) return
    const el = document.getElementById(hash.slice(1))
    if (!el) return

    el.scrollIntoView()
  }, [webhookEnabled, publicURL])

  return (
    <React.Fragment>
      {markdownDocs.map((md, i) => (
        <Card className='mb-12' id={md.id} key={i}>
          <CardContent>
            <div className='text-base text-ink'>
              <Markdown value={md.doc} />
            </div>
          </CardContent>
        </Card>
      ))}
    </React.Fragment>
  )
}
