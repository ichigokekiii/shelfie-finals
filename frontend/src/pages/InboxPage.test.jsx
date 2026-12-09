import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import InboxPage from './InboxPage'

it('lists the conversations', () => {
  render(
    <AuthContext.Provider value={{ user: { id: 4, name: 'Dee' }, isLoading: false }}>
      <MemoryRouter>
        <InboxPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Ana/ })).toHaveAttribute('href', '/messages/7')
})
