import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import MyProfilePage from './MyProfilePage'

const user = { id: 4, name: 'Dee', email: 'dee@example.com', location: 'Manila', avatar_url: null }

function renderAt(path) {
  render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={[path]}>
        <MyProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows the name and the listings tab', () => {
  renderAt('/me/listings')

  expect(screen.getByRole('heading', { level: 1, name: 'Dee' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Listings' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Edit Everyday backpack' })).toHaveAttribute('href', '/listings/13/edit')
  expect(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' })).toBeDisabled()
})

it('shows saved items on the saved tab', () => {
  renderAt('/me/saved')

  expect(screen.getByRole('heading', { name: 'Speckled ceramic mug' })).toBeInTheDocument()
})

it('shows requests with the answer buttons switched off', () => {
  renderAt('/me/requests')

  expect(screen.getByRole('button', { name: "Accept Ben's request" })).toBeDisabled()
  expect(screen.getByRole('button', { name: "Decline Ben's request" })).toBeDisabled()
})

it('shows the email on the about tab', () => {
  renderAt('/me/about')

  expect(screen.getByText('dee@example.com')).toBeInTheDocument()
})
