import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import LandingPage from './LandingPage'

it('offers a guest a way to start listing or browse', () => {
  render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Shelfie' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Start listing' })).toHaveAttribute('href', '/sell')
  expect(screen.getByRole('link', { name: 'Browse the feed' })).toHaveAttribute('href', '/browse')
})
