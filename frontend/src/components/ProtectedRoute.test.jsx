import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import ProtectedRoute from './ProtectedRoute'

function LoginDestination() {
  const { state } = useLocation()

  return <p>Log in to continue to {state.from.pathname}{state.from.search}</p>
}

function renderAccount(user, isLoading) {
  render(
    <AuthContext.Provider value={{ user, isLoading }}>
      <MemoryRouter initialEntries={['/account?tab=profile']}>
        <Routes>
          <Route path="/login" element={<LoginDestination />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/account" element={<h1>Your account</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('sends guests to login and keeps their intended destination', () => {
  renderAccount(null, false)

  expect(screen.getByText('Log in to continue to /account?tab=profile')).toBeInTheDocument()
})

it('shows the account route to a signed-in user', () => {
  renderAccount({ id: 1 }, false)

  expect(screen.getByRole('heading', { name: 'Your account' })).toBeInTheDocument()
})

it('shows a loading message during session restoration', () => {
  renderAccount(null, true)

  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
})
