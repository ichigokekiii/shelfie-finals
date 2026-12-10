import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AuthProvider from './auth/AuthProvider'
import api from './lib/api'
import App from './App'

vi.mock('./lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  getCsrfCookie: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}))

// These tests only check which page each address opens. Each page is swapped for a
// tiny fake, so a page can be redesigned without breaking the routing tests.
vi.mock('./pages/LandingPage', () => ({ default: () => <h1>LandingPage</h1> }))
vi.mock('./pages/FeedPage', () => ({ default: () => <h1>FeedPage</h1> }))
vi.mock('./pages/ListingPage', () => ({ default: () => <h1>ListingPage</h1> }))
vi.mock('./pages/SellerPage', () => ({ default: () => <h1>SellerPage</h1> }))
vi.mock('./pages/SellPage', () => ({ default: () => <h1>SellPage</h1> }))
vi.mock('./pages/SellDetailsPage', () => ({ default: () => <h1>SellDetailsPage</h1> }))
vi.mock('./pages/ListingFormPage', () => ({ default: () => <h1>ListingFormPage</h1> }))
vi.mock('./pages/EditProfilePage', () => ({ default: () => <h1>EditProfilePage</h1> }))
vi.mock('./pages/InboxPage', () => ({ default: () => <h1>InboxPage</h1> }))
vi.mock('./pages/ThreadPage', () => ({ default: () => <h1>ThreadPage</h1> }))
vi.mock('./pages/NotFoundPage', () => ({ default: () => <h1>NotFoundPage</h1> }))
// This fake keeps the header, because the sign out test needs the profile menu.
vi.mock('./pages/MyProfilePage', async () => {
  const { default: AppLayout } = await import('./components/AppLayout')
  return { default: () => <AppLayout><h1>MyProfilePage</h1></AppLayout> }
})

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

afterEach(() => vi.unstubAllEnvs())

it('shows the system check at /health', async () => {
  api.get.mockImplementation((path) =>
    path === '/health'
      ? Promise.resolve({ data: { status: 'ok', database: true } })
      : Promise.reject({ response: { status: 401 } }),
  )
  renderApp('/health')

  expect(await screen.findByText('Database connected')).toBeInTheDocument()
})

function signIn(role = 'member') {
  api.get.mockResolvedValue({ data: { data: { ...user, role } } })
}

function findHeading(name) {
  return screen.findByRole('heading', { level: 1, name })
}

it('shows the landing page at / to a guest', async () => {
  renderApp('/')

  expect(await findHeading('LandingPage')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Go to admin dashboard' })).not.toBeInTheDocument()
})

it('shows the feed at / to a member', async () => {
  signIn()
  renderApp('/')

  expect(await findHeading('FeedPage')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Go to admin dashboard' })).not.toBeInTheDocument()
})

it.each(['/', '/me/about'])('links an admin on %s to the configured dashboard', async (path) => {
  vi.stubEnv('VITE_ADMIN_URL', 'http://localhost:8020/admin')
  signIn('admin')
  renderApp(path)

  expect(await screen.findByRole('link', { name: 'Go to admin dashboard' }))
    .toHaveAttribute('href', 'http://localhost:8020/admin')
})

it('uses the browser hostname for the local admin dashboard', async () => {
  vi.stubEnv('VITE_ADMIN_URL', '')
  vi.stubEnv('VITE_DEFAULT_ADMIN_URL', 'http://127.0.0.1:8010/admin')
  signIn('admin')
  renderApp('/')

  expect(await screen.findByRole('link', { name: 'Go to admin dashboard' }))
    .toHaveAttribute('href', 'http://localhost:8010/admin')
})

it('preserves an explicitly configured remote admin dashboard', async () => {
  vi.stubEnv('VITE_ADMIN_URL', 'https://admin.example.test/admin')
  signIn('admin')
  renderApp('/')

  expect(await screen.findByRole('link', { name: 'Go to admin dashboard' }))
    .toHaveAttribute('href', 'https://admin.example.test/admin')
})

it('shows neither home page while the session is being checked', () => {
  api.get.mockReturnValue(new Promise(() => {}))
  renderApp('/')

  expect(screen.getByRole('status')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
})

it.each([
  ['/browse', 'FeedPage'],
  ['/listings/1', 'ListingPage'],
  ['/users/1', 'SellerPage'],
  ['/nothing-here', 'NotFoundPage'],
])('shows a guest the public page at %s', async (path, page) => {
  renderApp(path)

  expect(await findHeading(page)).toBeInTheDocument()
})

const memberPages = [
  ['/sell', 'SellPage'],
  ['/sell/details', 'SellDetailsPage'],
  ['/listings/new', 'ListingFormPage'],
  ['/listings/1/edit', 'ListingFormPage'],
  ['/me/listings', 'MyProfilePage'],
  ['/me/saved', 'MyProfilePage'],
  ['/me/requests', 'MyProfilePage'],
  ['/me/about', 'MyProfilePage'],
  ['/me/edit', 'EditProfilePage'],
  ['/messages', 'InboxPage'],
  ['/messages/7', 'ThreadPage'],
]

it.each(memberPages)('shows a member the page at %s', async (path, page) => {
  signIn()
  renderApp(path)

  expect(await findHeading(page)).toBeInTheDocument()
})

it.each([...memberPages.map(([path]) => path), '/account', '/saved'])('sends a guest at %s to log in', async (path) => {
  renderApp(path)

  expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
})

// A small helper that prints the current address, so a test can read it.
function CurrentPath() {
  return <p data-testid="path">{useLocation().pathname}</p>
}

it.each([
  ['/account', '/me/about'],
  ['/saved', '/me/saved'],
])('redirects the old address %s to %s', async (from, to) => {
  signIn()
  render(
    <MemoryRouter initialEntries={[from]}>
      <AuthProvider>
        <App />
        <CurrentPath />
      </AuthProvider>
    </MemoryRouter>,
  )

  expect(await findHeading('MyProfilePage')).toBeInTheDocument()
  expect(screen.getByTestId('path')).toHaveTextContent(to)
})

it.each([
  ['the network fails', new Error('Network Error')],
  ['the backend returns a server error', { response: { status: 500 } }],
])('keeps the account visible and offers a retry when logout fails because %s', async (_, error) => {
  api.get.mockResolvedValue({ data: { data: user } })
  api.post.mockRejectedValue(error)
  renderApp('/me/about')

  expect(await findHeading('MyProfilePage')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Account: Ana' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not log out. Please try again.')
  expect(screen.getByRole('heading', { name: 'MyProfilePage' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Account: Ana' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled()
})
