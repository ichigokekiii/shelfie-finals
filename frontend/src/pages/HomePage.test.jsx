import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import HomePage from './HomePage'

vi.mock('./FeedPage', () => ({ default: () => <h1>FeedPage</h1> }))
vi.mock('./LandingPage', () => ({ default: () => <h1>LandingPage</h1> }))

function renderHome(auth) {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows guests the landing page', () => {
  renderHome({ user: null, isLoading: false })
  expect(screen.getByRole('heading', { name: 'LandingPage' })).toBeInTheDocument()
})

it('shows members the feed', () => {
  renderHome({ user: { id: 1, name: 'Mia' }, isLoading: false })
  expect(screen.getByRole('heading', { name: 'FeedPage' })).toBeInTheDocument()
})

it('shows neither while the session is still loading', () => {
  renderHome({ user: null, isLoading: true })
  expect(screen.queryByRole('heading', { name: 'LandingPage' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'FeedPage' })).not.toBeInTheDocument()
})
