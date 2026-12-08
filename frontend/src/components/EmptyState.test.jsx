import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import EmptyState from './EmptyState'

it('shows its title, message and action', () => {
  render(<EmptyState title="No listings yet" message="Sell something." action={<button type="button">Sell</button>} />)

  expect(screen.getByRole('heading', { name: 'No listings yet' })).toBeInTheDocument()
  expect(screen.getByText('Sell something.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Sell' })).toBeInTheDocument()
})
