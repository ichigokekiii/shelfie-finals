import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import NotFoundPage from './NotFoundPage'

it('says the page is missing and links back to browsing', () => {
  render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse listings' })).toHaveAttribute('href', '/browse')
})
