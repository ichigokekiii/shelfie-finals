import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import SellerPage from './SellerPage'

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

it('shows a seller with their available items, or not found', () => {
  const seller = renderSeller(1)
  expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Green track jacket/ })).toHaveAttribute('href', '/listings/1')
  expect(screen.queryByRole('link', { name: /Paperback book stack/ })).not.toBeInTheDocument()
  seller.unmount()

  renderSeller(999)
  expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
})
