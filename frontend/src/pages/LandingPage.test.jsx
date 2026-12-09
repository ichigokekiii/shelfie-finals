import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getListings } from '../api/listings'
import AuthContext from '../auth/AuthContext'
import { sampleListings } from '../sample/listings'
import LandingPage from './LandingPage'

vi.mock('../api/listings', () => ({ getListings: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  getListings.mockResolvedValue({ data: sampleListings.slice(0, 12), meta: { current_page: 1, last_page: 1 } })
})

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

it('has a section for each of mockups 02, 03 and 04', async () => {
  renderLanding()

  expect(await screen.findByRole('region', { name: 'Finds, not classifieds.' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'One photo. Several listings.' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Keep it in use.' })).toBeInTheDocument()
})

it('lists the three steps and links "Try it" to the sell flow', () => {
  renderLanding()

  const how = screen.getByRole('region', { name: 'One photo. Several listings.' })
  expect(within(how).getAllByRole('listitem')).toHaveLength(3)
  expect(within(how).getByRole('link', { name: 'Try it' })).toHaveAttribute('href', '/sell')
})

it('shows the recent listings from the API, each linking to its listing', async () => {
  renderLanding()

  const preview = await screen.findByRole('region', { name: 'Finds, not classifieds.' })
  const links = within(preview).getAllByRole('link')
  expect(links).toHaveLength(10)
  links.forEach((link) => expect(link.getAttribute('href')).toMatch(/^\/listings\/\d+$/))
  expect(getListings).toHaveBeenCalledWith({}, 1)
})

it('hides the preview quietly when the listings fail to load', async () => {
  getListings.mockRejectedValue(new Error('offline'))
  renderLanding()

  await waitFor(() => expect(getListings).toHaveBeenCalled())
  expect(screen.queryByRole('region', { name: 'Finds, not classifieds.' })).not.toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Shelfie' })).toBeInTheDocument()
})

it('hides the preview when there are no listings yet', async () => {
  getListings.mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1 } })
  renderLanding()

  await waitFor(() => expect(getListings).toHaveBeenCalled())
  expect(screen.queryByRole('region', { name: 'Finds, not classifieds.' })).not.toBeInTheDocument()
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

it('shows no saved marks to a guest', async () => {
  renderLanding()
  await screen.findByRole('region', { name: 'Finds, not classifieds.' })

  expect(document.querySelector('[aria-pressed="true"]')).toBeNull()
})
