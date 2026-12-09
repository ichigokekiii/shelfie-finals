import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import ErrorMessage from './ErrorMessage'

it('offers Retry only when onRetry is given', () => {
  const handleRetry = vi.fn()
  const { rerender } = render(<ErrorMessage message="Could not load." />)

  expect(screen.getByRole('alert')).toHaveTextContent('Could not load.')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()

  rerender(<ErrorMessage message="Could not load." onRetry={handleRetry} />)
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(handleRetry).toHaveBeenCalledTimes(1)
})
