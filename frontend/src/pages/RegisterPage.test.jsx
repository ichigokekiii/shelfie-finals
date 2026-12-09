import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import App from '../App'
import useAuth from '../auth/useAuth'

vi.mock('../auth/useAuth', () => ({ default: vi.fn() }))
// A fake page, so these tests do not depend on how the real screen looks.
vi.mock('./HomePage', () => ({ default: () => <h1>Home page</h1> }))
vi.mock('./MyProfilePage', () => ({ default: () => <h1>Profile page</h1> }))

const register = vi.fn()
const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'member', location: null }

function renderRegister(state) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/register', state }]}>
      <App />
    </MemoryRouter>,
  )
}

function fillRegistrationFields() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: user.name } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: user.email } })
  fireEvent.change(screen.getByLabelText('Password', { exact: true }), {
    target: { value: 'test-password' },
  })
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: 'test-password' },
  })
}

beforeEach(() => {
  vi.resetAllMocks()
  useAuth.mockReturnValue({ user: null, isLoading: false, register })
  // Like the real provider, a successful registration also signs the user in.
  register.mockImplementation(async () => {
    useAuth.mockReturnValue({ user, isLoading: false, register })
    return user
  })
})

it('shows a field error for a taken email', async () => {
  register.mockRejectedValue({
    response: {
      status: 422,
      data: { errors: { email: ['The email has already been taken.'] } },
    },
  })
  renderRegister()
  fillRegistrationFields()

  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

  const email = screen.getByLabelText('Email')
  await screen.findByText('The email has already been taken.')
  expect(email).toHaveAttribute('aria-invalid', 'true')
  expect(email).toHaveAccessibleDescription('The email has already been taken.')
})

it('registers with the four account fields and returns to the protected page', async () => {
  renderRegister({ from: { pathname: '/me/about' } })
  fillRegistrationFields()

  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(register).toHaveBeenCalledExactlyOnceWith({
    name: 'Ana',
    email: 'ana@example.com',
    password: 'test-password',
    password_confirmation: 'test-password',
  })
  expect(await screen.findByRole('heading', { name: 'Profile page' })).toBeInTheDocument()
})

it('goes home after registering without a protected destination', async () => {
  renderRegister()
  fillRegistrationFields()

  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(await screen.findByRole('heading', { name: 'Home page' })).toBeInTheDocument()
})

it('keeps the destination when switching from the log in tab', () => {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: '/me/about' } } }]}>
      <App />
    </MemoryRouter>,
  )

  fireEvent.click(screen.getByRole('link', { name: 'Create account' }))
  fillRegistrationFields()
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

  return screen.findByRole('heading', { name: 'Profile page' })
})

it('keeps the registration form hidden during session restoration', () => {
  useAuth.mockReturnValue({ user: null, isLoading: true, register })
  renderRegister()

  expect(screen.getByRole('status')).toHaveTextContent('Loading…')
  expect(screen.queryByRole('button', { name: 'Create account' })).not.toBeInTheDocument()
})
