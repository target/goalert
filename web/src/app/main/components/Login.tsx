import React, { useEffect, useState } from 'react'
import { getParameterByName } from '../../util/query_param'
import { pathPrefix, applicationName } from '../../env'

import logoImgSrc from '../../public/logos/lightmode_logo.svg'
import darkModeLogoImgSrc from '../../public/logos/darkmode_logo.svg'

const PROVIDERS_URL = pathPrefix + '/api/v2/identity/providers'

type Field = {
  ID: string
  Label: string
  Password: string
  Required: boolean
}

type Provider = {
  ID: string
  Fields: Field[]
  Hidden: boolean
  LogoUrl: string
  Title: string
  URL: string
}

/*
 * Full-screen login form. Mobile-first: a single centred card that fits a
 * 375px viewport, with the provider forms stacked vertically.
 */
export default function Login(): React.JSX.Element {
  const [error, setError] = useState(getParameterByName('login_error') || '')
  const [providers, setProviders] = useState<Provider[]>([])
  const [dark, setDark] = useState(
    typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    // get providers
    fetch(PROVIDERS_URL)
      .then((res) => res.json())
      .then((data) => setProviders(data))
      .catch((err) => setError(err))

    // Follow the theme, in case the user switches while logged out.
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains('dark')),
    )
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })

    return () => observer.disconnect()
  }, [])

  /*
   * Renders a field from a provider
   */

  function renderField(field: Field): React.JSX.Element {
    const {
      ID: id, // unique name/identifier of the field
      Label: label, // placeholder text that is displayed to the use in the field
      Password: password, // indicates that a field should be treated as a password
      Required: required, // indicates that a field must not be empty
    } = field

    return (
      <div key={id}>
        <label className='ga-label' htmlFor={'login-' + id}>
          {label}
        </label>
        <input
          className='ga-input'
          id={'login-' + id}
          name={id}
          required={required}
          type={password ? 'password' : 'text'}
        />
      </div>
    )
  }

  /*
   * Renders a divider if there is another provider after
   */
  function renderHasNextDivider(
    idx: number,
    len: number,
  ): React.JSX.Element | undefined {
    if (idx + 1 >= len) return

    return (
      <div className='my-4 flex items-center gap-3' key={'divider-' + idx}>
        <div className='h-px flex-1 bg-line' />
        <span className='text-sm text-ink-faint'>or</span>
        <div className='h-px flex-1 bg-line' />
      </div>
    )
  }

  /*
   * Renders a provider given from initial GET request
   */

  function renderProvider(
    provider: Provider,
    idx: number,
    len: number,
  ): React.JSX.Element | null {
    const {
      ID: id, // unique identifier of the provider
      Fields: fields, // holds a list of fields to include with the request
      Hidden: hidden, // indicates that the provider is not intended for user visibility
      LogoUrl: logoUrl, // optional URL of an icon to display with the provider
      Title: title, // user-viable string for identifying this provider
      URL: url, // the location of the form action (POST)
    } = provider
    if (hidden) return null

    // create login button
    const loginIcon = logoUrl ? (
      <img alt='GoAlert' className='h-5 w-5' src={logoUrl} />
    ) : null

    const loginButton = (
      <button className='ga-btn ga-btn-primary w-full' type='submit'>
        {loginIcon}
        {fields?.length ? 'Login' : `Login with ${title}`}
      </button>
    )

    let form = loginButton
    if (fields?.length) {
      form = (
        <div className='flex flex-col gap-3'>
          {fields.map((field: Field) => renderField(field))}
          {loginButton}
        </div>
      )
    }

    return (
      <React.Fragment key={idx}>
        <form
          action={url}
          className={fields?.length ? 'flex flex-col gap-3' : undefined}
          id={'auth-' + id}
          method='post'
        >
          {form}
        </form>
        {renderHasNextDivider(idx, len)}
      </React.Fragment>
    )
  }

  const logo = dark ? (
    <img alt='GoAlert' src={darkModeLogoImgSrc} height={61} />
  ) : (
    <img alt='GoAlert' src={logoImgSrc} height={61} />
  )

  return (
    <div
      className='flex min-h-full w-full items-center justify-center bg-canvas p-4'
      id='login-page'
    >
      <div className='ga-card w-full max-w-sm p-6'>
        <div className='mb-6 flex items-center justify-center gap-2'>
          {logo}
          <span className='text-xl font-bold'>
            <b>{applicationName}</b>
          </span>
        </div>

        <div className='flex flex-col gap-4'>
          {providers.map((provider, idx) =>
            renderProvider(provider, idx, providers.length),
          )}

          {error && (
            <p className='text-center text-sm font-medium text-err'>
              {error.toString()}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
