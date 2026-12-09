import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import SellerPage from './SellerPage'

// Adds a seller who has only a sold item, so their profile has nothing to show.
vi.mock('../sample/listings', async (importOriginal) => {
  const original = await importOriginal()
  const quiet = { id: 77, name: 'Quinn', location: null, avatar_url: null }
  const sold = { ...original.sampleListings[0], id: 700, seller: quiet, status: 'sold' }
  return {
    ...original,
    sampleSellers: [...original.sampleSellers, quiet],
    sampleListings: [...original.sampleListings, sold],
  }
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

it('shows a seller with their available items only', () => {
  renderSeller(1)

  expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  expect(screen.getByText('Manila')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Green track jacket/ })).toHaveAttribute('href', '/listings/1')
  expect(screen.queryByRole('link', { name: /Paperback book stack/ })).not.toBeInTheDocument()
})

it('says so when the seller has nothing for sale', () => {
  renderSeller(77)

  expect(screen.getByRole('heading', { level: 1, name: 'Quinn' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Nothing for sale right now' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse other items' })).toHaveAttribute('href', '/browse')
})

it('shows not found for an unknown seller', () => {
  renderSeller(999)

  expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
})
