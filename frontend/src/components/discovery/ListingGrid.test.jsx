import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { saveListing } from '../../api/saves'
import AuthContext from '../../auth/AuthContext'
import ListingGrid from './ListingGrid'

vi.mock('../../api/saves', () => ({ saveListing: vi.fn(), unsaveListing: vi.fn() }))

const seller = { id: 1, name: 'Ana', location: null, avatar_url: null }
const listings = [
  { id: 1, title: 'Jacket', price_centavos: 100000, status: 'available', is_saved: false, is_owner: false, images: [], seller },
  { id: 2, title: 'My lamp', price_centavos: 50000, status: 'available', is_saved: false, is_owner: true, images: [], seller },
]

function renderGrid(user) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={['/browse']}>
        <Routes>
          <Route path="/browse" element={<ListingGrid listings={listings} />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  saveListing.mockResolvedValue()
})

it('saves a card on the server and offers no bookmark on your own item', async () => {
  renderGrid({ id: 4, name: 'Dee' })
  expect(screen.queryByRole('button', { name: 'Save My lamp' })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Save Jacket' }))

  expect(screen.getByRole('button', { name: 'Save Jacket' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(saveListing).toHaveBeenCalledWith(1))
})

it('sends a guest to the login page from the bookmark', () => {
  renderGrid(null)

  fireEvent.click(screen.getByRole('button', { name: 'Save Jacket' }))

  expect(screen.getByText('Login page')).toBeInTheDocument()
  expect(saveListing).not.toHaveBeenCalled()
})
