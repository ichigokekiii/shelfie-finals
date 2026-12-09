import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getPublicProfile } from '../api/profile'
import AuthContext from '../auth/AuthContext'
import { sampleListings, sampleSellers } from '../sample/listings'
import SellerPage from './SellerPage'

vi.mock('../api/profile', () => ({ getPublicProfile: vi.fn() }))

const ana = sampleSellers[0]
const anaListings = sampleListings.filter((listing) => listing.seller.id === ana.id && listing.status === 'available')

// The shape of GET /users/{id}: the seller, plus a flat array of their listings.
function profileBody(listings) {
  return { data: ana, listings }
}

beforeEach(() => {
  vi.clearAllMocks()
})

function renderSeller(id) {
  return render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter initialEntries={[`/users/${id}`]}>
        <Routes>
          <Route path="/users/:id" element={<SellerPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows a spinner while the profile loads', () => {
  getPublicProfile.mockReturnValue(new Promise(() => {}))
  renderSeller(1)

  expect(screen.getByRole('status')).toHaveTextContent('Loading')
})

it('shows a seller with their listings from the API', async () => {
  getPublicProfile.mockResolvedValue(profileBody(anaListings))
  renderSeller(1)

  expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  expect(screen.getByText('Manila')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Green track jacket/ })).toHaveAttribute('href', '/listings/1')
  expect(getPublicProfile).toHaveBeenCalledWith('1')
})

it('says so when the seller has nothing for sale', async () => {
  getPublicProfile.mockResolvedValue(profileBody([]))
  renderSeller(1)

  expect(await screen.findByRole('heading', { name: 'Nothing for sale right now' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse other items' })).toHaveAttribute('href', '/browse')
})

it('shows not found when the API answers 404', async () => {
  getPublicProfile.mockRejectedValue({ response: { status: 404 } })
  renderSeller(999)

  expect(await screen.findByRole('heading', { name: /not found/i })).toBeInTheDocument()
})

it('shows an error with Retry when the load fails', async () => {
  getPublicProfile.mockRejectedValueOnce(new Error('offline'))
  getPublicProfile.mockResolvedValue(profileBody(anaListings))
  renderSeller(1)

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this profile.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
})
