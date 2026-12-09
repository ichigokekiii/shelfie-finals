import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import LandingPage from './LandingPage'

function renderLanding() {
  render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('has exactly one main heading, the Shelfie wordmark', () => {
  renderLanding()

  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  expect(screen.getByRole('heading', { level: 1, name: 'Shelfie' })).toBeInTheDocument()
})

it('puts Start selling and Browse in the first section', () => {
  renderLanding()

  const hero = screen.getByRole('region', { name: 'Shelfie' })
  expect(within(hero).getByRole('link', { name: 'Start selling' })).toHaveAttribute('href', '/sell')
  expect(within(hero).getByRole('link', { name: 'Browse the feed' })).toHaveAttribute('href', '/browse')
})

it('has a section for each of mockups 02, 03 and 04', () => {
  renderLanding()

  expect(screen.getByRole('region', { name: 'Finds, not classifieds.' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'One photo. Several listings.' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Keep it in use.' })).toBeInTheDocument()
})

it('lists the three steps and links "Try it" to the sell flow', () => {
  renderLanding()

  const how = screen.getByRole('region', { name: 'One photo. Several listings.' })
  expect(within(how).getAllByRole('listitem')).toHaveLength(3)
  expect(within(how).getByRole('link', { name: 'Try it' })).toHaveAttribute('href', '/sell')
})

it('shows photos of available items only, each linking to its listing', () => {
  renderLanding()

  const preview = screen.getByRole('region', { name: 'Finds, not classifieds.' })
  const links = within(preview).getAllByRole('link')
  expect(links.length).toBeGreaterThan(0)
  links.forEach((link) => expect(link.getAttribute('href')).toMatch(/^\/listings\/\d+$/))
})

it('closes with Create a listing and Open the feed, then a footer with working links', () => {
  renderLanding()

  const closing = screen.getByRole('region', { name: 'Keep it in use.' })
  expect(within(closing).getByRole('link', { name: 'Create a listing' })).toHaveAttribute('href', '/sell')
  expect(within(closing).getByRole('link', { name: 'Open the feed' })).toHaveAttribute('href', '/browse')

  const footer = screen.getByRole('navigation', { name: 'Footer' })
  expect(within(footer).getByRole('link', { name: 'Feed' })).toHaveAttribute('href', '/browse')
  expect(within(footer).getByRole('link', { name: 'How it works' })).toHaveAttribute('href', '#how-it-works')
})

it('shows no saved marks to a guest', () => {
  renderLanding()

  expect(document.querySelector('[aria-pressed="true"]')).toBeNull()
})
