import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import useAuth from '../auth/useAuth'
import LoginPage from '../pages/LoginPage'
import ProtectedRoute from './ProtectedRoute'
import SessionExpiredRedirect from './SessionExpiredRedirect'

vi.mock('../components/AuthLayout', () => ({ default: ({ children }) => <div>{children}</div> }))

function renderAt(path, auth) {
  const value = { user: null, isLoading: false, login: vi.fn(), clearSessionExpired: vi.fn(), ...auth }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <SessionExpiredRedirect />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/listings/5" element={<h1>Listing page</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/me/saved" element={<h1>Saved</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return value
}

it('sends a member whose session ended from a public page to login with a message', () => {
  const auth = renderAt('/listings/5', { sessionExpired: true })

  expect(screen.getByRole('alert')).toHaveTextContent('Your session expired. Please sign in again.')
  expect(auth.clearSessionExpired).toHaveBeenCalled()
})

it('shows the message after a protected page redirects an expired session', () => {
  renderAt('/me/saved', { sessionExpired: true })

  expect(screen.getByRole('alert')).toHaveTextContent('Your session expired. Please sign in again.')
})

it('does not show the message to a guest who was never signed in', () => {
  renderAt('/me/saved', { sessionExpired: false })

  expect(screen.queryByText(/session expired/i)).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
})

it('keeps the message on screen but clears it from the router state', () => {
  function ShowState() {
    return <p data-testid="router-state">{String(useLocation().state?.sessionExpired)}</p>
  }
  const value = { user: null, isLoading: false, login: vi.fn(), clearSessionExpired: vi.fn(), sessionExpired: true }
  render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={['/listings/5']}>
        <SessionExpiredRedirect />
        <ShowState />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/listings/5" element={<h1>Listing page</h1>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('Your session expired')
  expect(screen.getByTestId('router-state')).toHaveTextContent('undefined')
})

it('goes through a full cycle with the real provider and flag', async () => {
  const { default: api, setUnauthorizedHandler } = await import('../lib/api')
  const { default: AuthProvider } = await import('../auth/AuthProvider')
  const { AxiosError } = await import('axios')
  const { fireEvent, waitFor } = await import('@testing-library/react')
  const member = { id: 1, name: 'Ana', role: 'member' }
  const answer = (status, data = {}) => (config) => {
    const response = { status, data, headers: {}, config }
    if (status < 400) return Promise.resolve(response)
    return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response))
  }
  api.defaults.adapter = (config) => {
    if (config.url === '/user') return answer(200, { data: member })(config)
    if (config.url === '/login') return answer(200, { data: member })(config)
    if (config.url === '/sanctum/csrf-cookie') return answer(204)(config)
    return answer(401)(config)
  }

  function Probe() {
    const { user } = useAuth()
    if (!user) return <p>Checking account</p>
    return <button onClick={() => api.get('/me/saves').catch(() => {})}>Load saves</button>
  }
  function Wrapper() {
    return (
      <AuthProvider>
        <MemoryRouter initialEntries={['/listings/5']}>
          <SessionExpiredRedirect />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/listings/5" element={<Probe />} />
            <Route path="/" element={<h1>Home</h1>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    )
  }
  render(<Wrapper />)

  fireEvent.click(await screen.findByRole('button', { name: 'Load saves' }))
  expect(await screen.findByText('Your session expired. Please sign in again.')).toBeInTheDocument()

  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret-pass' } })
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  await waitFor(() => expect(screen.queryByText(/session expired/i)).not.toBeInTheDocument())
  setUnauthorizedHandler(null)
})
