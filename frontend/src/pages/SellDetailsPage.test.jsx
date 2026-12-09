import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import SellDetailsPage from './SellDetailsPage'

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))

it('keeps edits when moving between items', () => {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/sell/details', state: { selectedIds: [20, 22] } }]}>
      <SellDetailsPage />
    </MemoryRouter>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'New listing' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Publish all' })).toBeDisabled()

  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Denim jacket' } })
  fireEvent.click(screen.getByRole('button', { name: 'Next item' }))
  expect(screen.getByLabelText('Title')).toHaveValue('Kettle')

  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByLabelText('Title')).toHaveValue('Denim jacket')
})
