import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary'

function BrokenPage() {
  throw new Error('secret stack detail')
}

beforeEach(() => {
  // React logs every caught render error. Silence it so the test output stays clean.
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

it('shows a friendly page with a way back to the feed when a child throws', () => {
  render(
    <ErrorBoundary>
      <BrokenPage />
    </ErrorBoundary>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to the feed' })).toHaveAttribute('href', '/browse')
  expect(screen.queryByText(/secret stack detail/)).not.toBeInTheDocument()
})

it('shows its children when nothing throws', () => {
  render(
    <ErrorBoundary>
      <p>All fine</p>
    </ErrorBoundary>,
  )

  expect(screen.getByText('All fine')).toBeInTheDocument()
})
