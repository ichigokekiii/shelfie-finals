import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import ListingPage from './ListingPage'

function renderListing(id, user = { id: 4, name: 'Dee' }) {
  return render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={[`/listings/${id}`]}>
        <Routes>
          <Route path="/listings/:id" element={<ListingPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows an available listing, a sold one and an unknown one', () => {
  const available = renderListing(1)
  expect(screen.getByRole('heading', { level: 1, name: 'Green track jacket' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '/users/1')
  expect(screen.getByRole('button', { name: 'Ask to buy' })).toBeDisabled()
  available.unmount()

  const sold = renderListing(7)
  expect(screen.getByText(/no longer available/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ask to buy' })).not.toBeInTheDocument()
  sold.unmount()

  renderListing(999)
  expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
})

it('never offers a guest the owner controls', () => {
  // Listing 13 has is_owner true in the sample data.
  renderListing(13, null)

  expect(screen.queryByRole('link', { name: 'Edit listing' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Log in to contact Dee' })).toHaveAttribute('href', '/login')
})
