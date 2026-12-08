import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import Header from './Header'

const member = { id: 1, name: 'Ana', email: 'ana@example.com' }

function renderHeader(user) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false, logout: vi.fn() }}>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows the wordmark and account links to a guest', () => {
  renderHeader(null)

  expect(screen.getByRole('link', { name: 'Shelfie' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login')
  expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/register')
})

it('opens the profile menu for a member', () => {
  renderHeader(member)

  expect(screen.getByRole('link', { name: 'Messages' })).toHaveAttribute('href', '/messages')
  expect(screen.queryByRole('link', { name: 'Sell an item' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Account: Ana' }))

  expect(screen.getByRole('link', { name: 'Sell an item' })).toHaveAttribute('href', '/sell')
  expect(screen.getByRole('link', { name: 'My listings' })).toHaveAttribute('href', '/me/listings')
  expect(screen.getByRole('link', { name: 'Saved' })).toHaveAttribute('href', '/saved')
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
})

it.each([
  ['Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ['a press outside', () => fireEvent.pointerDown(document.body)],
  ['tabbing away', () => fireEvent.blur(screen.getByRole('button', { name: 'Sign out' }), {
    relatedTarget: screen.getByRole('link', { name: 'Shelfie' }),
  })],
  ['choosing an item', () => fireEvent.click(screen.getByRole('link', { name: 'Saved' }))],
])('closes the profile menu on %s', (_, close) => {
  renderHeader(member)
  const button = screen.getByRole('button', { name: 'Account: Ana' })
  fireEvent.click(button)

  close()

  expect(button).toHaveAttribute('aria-expanded', 'false')
})
