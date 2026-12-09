import { Component } from 'react'
import EmptyState from './EmptyState'
import { primaryLink } from './linkStyles'
import pageWidth from './pageWidth'

// An error boundary catches errors thrown while its children render.
// React only supports this in a class component, so this is the one class in the app.
class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    // A plain link reloads the page, which also clears the error.
    // The header is left out because it could be the part that broke.
    return (
      <main className={`${pageWidth} py-10`}>
        <EmptyState
          headingLevel="h1"
          title="Something went wrong"
          message="Please try again. If it keeps happening, come back a little later."
          action={<a href="/browse" className={primaryLink}>Back to the feed</a>}
        />
      </main>
    )
  }
}

export default ErrorBoundary
