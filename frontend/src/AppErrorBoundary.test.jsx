import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import AuthProvider from './auth/AuthProvider'
import api from './lib/api'
import App from './App'

vi.mock('./lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  getCsrfCookie: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}))

// A page that crashes while rendering.
vi.mock('./pages/FeedPage', () => ({
  default: () => {
    throw new Error('page crashed')
  },
}))

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  api.get.mockRejectedValue({ response: { status: 401 } })
})

it('shows the friendly error page when a route crashes', async () => {
  render(
    <MemoryRouter initialEntries={['/browse']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )

  expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
})
