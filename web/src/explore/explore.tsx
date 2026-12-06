import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { GraphiQL } from 'graphiql'
import { Provider as ReduxProvider } from 'react-redux'
import { ThemeProvider } from '../app/theme/themeConfig'
import Login from '../app/main/components/Login'
import store from '../app/reduxStore'

import 'graphiql/graphiql.css'

const App = (): React.JSX.Element => {
  const path = location.host + location.pathname.replace(/\/explore.*$/, '')
  const [needLogin, setNeedLogin] = useState(false)

  if (needLogin) {
    return (
      <div className='relative flex h-full flex-grow' id='app-root'>
        <Login />
      </div>
    )
  }

  return (
    <GraphiQL
      headerEditorEnabled
      fetcher={async (graphQLParams) => {
        const resp = await fetch(location.protocol + '//' + path, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(graphQLParams),
          credentials: 'same-origin',
        })
        if (resp.status === 401) {
          setNeedLogin(true)
        }
        return resp.json().catch(() => resp.text())
      }}
    />
  )
}

const container = createRoot(document.getElementById('root') as HTMLElement)

container.render(
  <div className='h-screen'>
    <ThemeProvider>
      <ReduxProvider store={store}>
        <App />
      </ReduxProvider>
    </ThemeProvider>
  </div>,
)
