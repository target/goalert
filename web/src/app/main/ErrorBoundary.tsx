import React from 'react'
import { GenericError } from '../error-pages'

type ErrorBoundaryProps = React.PropsWithChildren

type ErrorBoundaryState = {
  hasError: boolean
}

export default class ErrorBoundary extends React.PureComponent<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state = { hasError: false }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Display fallback UI
    this.setState({ hasError: true })
    console.error(error, info)
    // TODO: log and/or call some API
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return <GenericError />
    }
    return this.props.children
  }
}
