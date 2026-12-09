import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { deleteListing, updateListing } from '../api/listings'
import ListingFormPage from './ListingFormPage'

vi.mock('../api/listings', () => ({
  createListing: vi.fn(),
  updateListing: vi.fn(),
  deleteListing: vi.fn(),
  markListingSold: vi.fn(),
}))

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))
vi.mock('./NotFoundPage', () => ({ default: () => <h1>Page not found</h1> }))

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/listings/new" element={<ListingFormPage />} />
        <Route path="/listings/:id/edit" element={<ListingFormPage />} />
        <Route path="/listings/:id" element={<h1>Listing page</h1>} />
        <Route path="/me/listings" element={<h1>My listings page</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
})

it('shows an error beside a field left empty on a new listing', () => {
  renderAt('/listings/new')

  expect(screen.getByRole('heading', { level: 1, name: 'Add an item' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled()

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

it('goes to the listing page after saving an edit', async () => {
  updateListing.mockResolvedValue({ id: 13 })
  renderAt('/listings/13/edit')

  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByRole('heading', { name: 'Listing page' })).toBeInTheDocument()
})

it('goes to my listings after deleting', async () => {
  deleteListing.mockResolvedValue()
  renderAt('/listings/13/edit')

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))

  await waitFor(() => expect(screen.getByRole('heading', { name: 'My listings page' })).toBeInTheDocument())
})
