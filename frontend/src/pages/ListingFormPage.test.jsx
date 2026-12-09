import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it, vi } from 'vitest'
import ListingFormPage from './ListingFormPage'

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))
vi.mock('./NotFoundPage', () => ({ default: () => <h1>Page not found</h1> }))

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/listings/new" element={<ListingFormPage />} />
        <Route path="/listings/:id/edit" element={<ListingFormPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

it('shows an error beside a field left empty on a new listing', () => {
  renderAt('/listings/new')

  expect(screen.getByRole('heading', { level: 1, name: 'Add an item' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled()

  fireEvent.blur(screen.getByLabelText('Title'))
  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Enter a title.')
})

it('fills the form with the listing being edited', () => {
  renderAt('/listings/13/edit')

  expect(screen.getByRole('heading', { level: 1, name: 'Edit listing' })).toBeInTheDocument()
  expect(screen.getByLabelText('Title')).toHaveValue('Everyday backpack')
  expect(screen.getByLabelText('Price in pesos')).toHaveValue(700)
  expect(screen.getByRole('radio', { name: 'Good' })).toBeChecked()
})

it('shows the not-found page for an unknown id', () => {
  renderAt('/listings/999/edit')

  expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})

it('does not offer the form for someone else’s listing', () => {
  renderAt('/listings/1/edit')

  expect(screen.getByRole('heading', { name: 'This is not your listing' })).toBeInTheDocument()
  expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
})
