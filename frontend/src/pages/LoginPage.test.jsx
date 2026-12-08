import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '../App'
import useAuth from '../auth/useAuth'

vi.mock('../auth/useAuth', () => ({ default: vi.fn() }))

const login = vi.fn()
const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'member', location: null }

function CurrentLocation() {
  const { pathname, search, hash } = useLocation()
  return <output aria-label="Current location">{pathname}{search}{hash}</output>
}

function renderLogin(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state }]}>
      <App />
      <CurrentLocation />
    </MemoryRouter>,
  )
}

function fillLoginFields() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: user.email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } })
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({ user: null, isLoading: false, login })
  login.mockResolvedValue(user)
})

it('shows and clears the server error under the edited email field', async () => {
  login.mockRejectedValue({
    response: {
      status: 422,
      data: { errors: { email: ['These credentials do not match our records.'] } },
    },
  })
  renderLogin()
  fillLoginFields()

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  const email = screen.getByLabelText('Email')
  await screen.findByText('These credentials do not match our records.')
  expect(email).toHaveAttribute('aria-invalid', 'true')
  expect(email).toHaveAccessibleDescription('These credentials do not match our records.')

  fireEvent.change(email, { target: { value: 'other@example.com' } })
  expect(email).not.toHaveAttribute('aria-invalid')
  expect(screen.queryByText('These credentials do not match our records.')).not.toBeInTheDocument()
})

it('sends one login request on a double click', () => {
  login.mockImplementation(() => new Promise(() => {}))
  renderLogin()
  fillLoginFields()

  const submit = screen.getByRole('button', { name: 'Log in' })
  fireEvent.click(submit)
  fireEvent.click(submit)

  expect(login).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
})

it('shows the wait message on 429', async () => {
  login.mockRejectedValue({ response: { status: 429 } })
  renderLogin()
  fillLoginFields()

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Too many attempts. Please wait a minute and try again.',
  )
  expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
})

it('returns the user to the protected destination after login', async () => {
  login.mockImplementation(async () => {
    useAuth.mockReturnValue({ user, isLoading: false, login })
    return user
  })
  renderLogin({ from: { pathname: '/account', search: '?tab=profile', hash: '#details' } })
  fillLoginFields()

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByRole('heading', { name: 'Your account' })).toBeInTheDocument()
  expect(screen.getByLabelText('Current location')).toHaveTextContent('/account?tab=profile#details')
})

it('goes home after login without a protected destination', async () => {
  renderLogin()
  fillLoginFields()

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

  expect(await screen.findByRole('heading', { name: 'Welcome to Shelfie' })).toBeInTheDocument()
})

it('sends a signed-in visitor home even with a destination in login history', async () => {
  useAuth.mockReturnValue({ user, isLoading: false, login })
  renderLogin({ from: { pathname: '/account' } })

  expect(await screen.findByRole('heading', { name: 'Welcome to Shelfie' })).toBeInTheDocument()
})

it('keeps the login form hidden during session restoration', () => {
  useAuth.mockReturnValue({ user: null, isLoading: true, login })
  renderLogin()

  expect(screen.getByText('Loading…')).toHaveAttribute('role', 'status')
  expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument()
})
