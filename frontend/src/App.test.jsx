import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import AuthProvider from './auth/AuthProvider'
import api from './lib/api'
import App from './App'

vi.mock('./lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  getCsrfCookie: vi.fn(),
}))

const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'member', location: null }

function renderApp(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  api.get.mockRejectedValue({ response: { status: 401 } })
})

it('shows the system check at /health', async () => {
  api.get.mockImplementation((path) =>
    path === '/health'
      ? Promise.resolve({ data: { status: 'ok', database: true } })
      : Promise.reject({ response: { status: 401 } }),
  )
  renderApp('/health')

  expect(await screen.findByText('Database connected')).toBeInTheDocument()
})

it('shows the public home page at /', async () => {
  renderApp('/')

  expect(screen.getByRole('heading', { name: 'Welcome to Shelfie' })).toBeInTheDocument()
  expect(screen.getByText('Listings will show here.')).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/register')
  expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
  expect(screen.getByText('Create an account to save, message and sell.')).toBeInTheDocument()
})

it.each([
  ['the network fails', new Error('Network Error')],
  ['the backend returns a server error', { response: { status: 500 } }],
])('keeps the account visible and offers a retry when logout fails because %s', async (_, error) => {
  api.get.mockResolvedValue({ data: { data: user } })
  api.post.mockRejectedValue(error)
  renderApp('/account')

  expect(await screen.findByRole('heading', { name: 'Your account' })).toBeInTheDocument()
  expect(screen.getByText(user.email)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Account: Ana' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not log out. Please try again.')
  expect(screen.getByRole('heading', { name: 'Your account' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Account: Ana' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled()
})

it.each([
  ['/sell', 'Sell an item'],
  ['/me/listings', 'My listings'],
  ['/saved', 'Saved'],
  ['/messages', 'Messages'],
])('shows a coming soon page to a member at %s', async (path, title) => {
  api.get.mockResolvedValue({ data: { data: user } })
  renderApp(path)

  expect(await screen.findByRole('heading', { level: 1, name: `${title} is coming soon` })).toBeInTheDocument()
})
