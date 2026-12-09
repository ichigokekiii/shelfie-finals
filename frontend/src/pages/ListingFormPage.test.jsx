import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getCategories } from '../api/categories'
import { deleteListing, getListing, updateListing } from '../api/listings'
import { sampleCategories } from '../sample/categories'
import { sampleListings } from '../sample/listings'
import ListingFormPage from './ListingFormPage'

vi.mock('../api/listings', () => ({
  createListing: vi.fn(),
  updateListing: vi.fn(),
  deleteListing: vi.fn(),
  markListingSold: vi.fn(),
  getListing: vi.fn(),
}))
vi.mock('../api/categories', () => ({ getCategories: vi.fn() }))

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

// Listing 13 is the signed-in person's own listing, listing 1 belongs to someone else.
const own = sampleListings.find((item) => item.id === 13)
const other = sampleListings.find((item) => item.id === 1)

beforeEach(() => {
  vi.resetAllMocks()
  getCategories.mockResolvedValue(sampleCategories)
  getListing.mockImplementation(async (id) => {
    const found = sampleListings.find((item) => String(item.id) === String(id))
    if (!found) {
      throw { response: { status: 404 } }
    }
    return found
  })
})

it('shows an error beside a field left empty on a new listing', async () => {
  renderAt('/listings/new')

  expect(await screen.findByRole('heading', { level: 1, name: 'Add an item' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled()

  fireEvent.blur(screen.getByLabelText('Title'))
  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Enter a title.')
})

it('fills the form with the listing being edited', async () => {
  renderAt('/listings/13/edit')

  expect(await screen.findByRole('heading', { level: 1, name: 'Edit listing' })).toBeInTheDocument()
  expect(screen.getByLabelText('Title')).toHaveValue('Everyday backpack')
  expect(screen.getByLabelText('Price in pesos')).toHaveValue(700)
  expect(screen.getByRole('radio', { name: 'Good' })).toBeChecked()
})

it('shows the not-found page for an unknown id', async () => {
  renderAt('/listings/999/edit')

  expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
})

it('does not offer the form for someone else’s listing', async () => {
  renderAt('/listings/1/edit')

  expect(await screen.findByRole('heading', { name: 'This is not your listing' })).toBeInTheDocument()
  expect(screen.queryByLabelText('Title')).not.toBeInTheDocument()
})

it('goes to the listing page after saving an edit', async () => {
  updateListing.mockResolvedValue({ id: 13 })
  renderAt('/listings/13/edit')

  fireEvent.click(await screen.findByRole('button', { name: 'Save changes' }))

  expect(await screen.findByRole('heading', { name: 'Listing page' })).toBeInTheDocument()
})

it('goes to my listings after deleting', async () => {
  deleteListing.mockResolvedValue()
  renderAt('/listings/13/edit')

  fireEvent.click(await screen.findByRole('button', { name: 'Delete listing' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))

  await waitFor(() => expect(screen.getByRole('heading', { name: 'My listings page' })).toBeInTheDocument())
})

it('loads the real categories into the category dropdown', async () => {
  renderAt('/listings/new')

  const select = await screen.findByLabelText('Category')
  expect(getCategories).toHaveBeenCalled()
  expect(screen.getByRole('option', { name: 'Home' })).toHaveValue('4')
  expect(select).toHaveValue('')
})

it('shows the not-your-listing state when the server answers 403', async () => {
  getListing.mockRejectedValue({ response: { status: 403 } })
  renderAt('/listings/1/edit')

  expect(await screen.findByRole('heading', { name: 'This is not your listing' })).toBeInTheDocument()
})

it('shows an error with Retry when the listing cannot be loaded', async () => {
  getListing.mockRejectedValueOnce(new Error('Network Error'))
  renderAt('/listings/13/edit')

  expect(await screen.findByRole('alert')).toHaveTextContent('could not load the form')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByLabelText('Title')).toHaveValue(own.title)
  expect(other.is_owner).toBe(false)
})
