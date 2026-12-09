import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import SellPage from './SellPage'

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))

it('goes from the upload area to the item checklist', () => {
  render(
    <MemoryRouter initialEntries={['/sell']}>
      <SellPage />
    </MemoryRouter>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Sell an item' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeDisabled()
  expect(screen.getByRole('link', { name: 'Add a single item by hand' })).toHaveAttribute('href', '/listings/new')

  fireEvent.click(screen.getByRole('button', { name: 'Try it with the sample photo' }))

  expect(screen.getByRole('heading', { level: 1, name: 'New listing' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Add a box by hand' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  fireEvent.click(screen.getByRole('checkbox', { name: 'kettle' }))
  expect(screen.getByRole('button', { name: 'Item 3: kettle' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
})
