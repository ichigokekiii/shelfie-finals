import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import filterSample from '../lib/filterSample'
import FeedPage from './FeedPage'

// The real filterSample, wrapped so a test can make one call fail.
vi.mock('../lib/filterSample', async (importOriginal) => {
  const original = await importOriginal()
  return { default: vi.fn(original.default) }
})

// 30 listings so the feed has two pages of 24. Titles are "Thing 1" to "Thing 30", newest first.
vi.mock('../sample/listings', () => {
  const category = { id: 1, name: 'Clothes', slug: 'clothes' }
  const seller = { id: 1, name: 'Ana', location: null, avatar_url: null }
  const sampleListings = Array.from({ length: 30 }, (_, index) => ({
    id: index + 1,
    title: `Thing ${index + 1}`,
    description: '',
    condition: index % 2 === 0 ? 'good' : 'fair',
    price_centavos: (index + 1) * 10000,
    status: 'available',
    category: index < 10 ? category : { id: 3, name: 'Gadgets', slug: 'gadgets' },
    images: [],
    seller,
    is_owner: false,
    is_saved: false,
    created_at: `2026-11-${String(index + 1).padStart(2, '0')}T00:00:00Z`,
  }))
  sampleListings.push({ ...sampleListings[0], id: 99, title: 'Sold thing', status: 'sold' })
  return { sampleListings, sampleSellers: [seller] }
})

function ShowUrl() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <p data-testid="url">{location.pathname + location.search}</p>
      <button type="button" onClick={() => navigate(-1)}>Test back</button>
    </>
  )
}

function renderFeed(url = '/browse') {
  return render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter initialEntries={[url]}>
        <FeedPage />
        <ShowUrl />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const card = (name) => screen.queryByRole('heading', { name })
const cardCount = () => screen.getAllByRole('heading', { level: 3 }).length

it('loads the first 24 newest listings and never shows sold ones', async () => {
  renderFeed()
  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Browse listings' })).toBeInTheDocument()
  expect(cardCount()).toBe(24)
  expect(card('Sold thing')).not.toBeInTheDocument()
})

it('typing in the search box updates the address and the cards', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search listings' }), { target: { value: 'Thing 7' } })

  await waitFor(() => expect(cardCount()).toBe(1))
  expect(card('Thing 7')).toBeInTheDocument()
  expect(screen.getByTestId('url')).toHaveTextContent('/browse?q=Thing+7')
})

it('combines a category tab with the condition filter', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })

  fireEvent.click(screen.getByRole('button', { name: 'Clothes' }))
  await waitFor(() => expect(cardCount()).toBe(10))

  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
  fireEvent.change(screen.getByLabelText('Condition'), { target: { value: 'fair' } })

  await waitFor(() => expect(cardCount()).toBe(5))
  expect(screen.getByTestId('url')).toHaveTextContent('category=clothes&condition=fair')
})

it('sorts by price', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })

  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
  fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'cheapest' } })

  await waitFor(() => expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Thing 1'))
})

it('load more adds the next page once and then goes away', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  expect(card('Thing 6')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

  expect(await screen.findByRole('heading', { name: 'Thing 6' })).toBeInTheDocument()
  expect(cardCount()).toBe(30)
  expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
})

it('an impossible filter shows the empty state and Clear filters restores the feed and address', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })

  fireEvent.change(screen.getByRole('searchbox', { name: 'Search listings' }), { target: { value: 'zzz' } })
  expect(await screen.findByRole('heading', { name: 'Nothing on this shelf yet' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.getByRole('searchbox', { name: 'Search listings' })).toHaveValue('')
  expect(screen.getByTestId('url')).toHaveTextContent(/^\/browse$/)
})

it('keeps the filters from the address after a reload', async () => {
  renderFeed('/browse?category=gadgets&sort=priciest&q=thing')

  await screen.findByRole('heading', { name: 'Thing 30' })
  expect(screen.getByRole('searchbox', { name: 'Search listings' })).toHaveValue('thing')
  expect(screen.getByRole('button', { name: 'Gadgets' })).toHaveAttribute('aria-pressed', 'true')
  expect(cardCount()).toBe(20)
  expect(screen.getByRole('button', { name: 'Filters, 1 active' })).toBeInTheDocument()
})

it('does not crash on bad prices in the address', async () => {
  renderFeed('/browse?min_price=abc&max_price=-4')

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
})

it('a backwards price range is swapped and still finds listings', async () => {
  renderFeed('/browse?min_price=500&max_price=300')

  // Things 3 to 5 cost 300, 400 and 500 pesos.
  await waitFor(() => expect(cardCount()).toBe(3))
})

it('the search box follows the address when you go back', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  const search = screen.getByRole('searchbox', { name: 'Search listings' })

  fireEvent.click(screen.getByRole('button', { name: 'Clothes' }))
  fireEvent.change(search, { target: { value: 'Thing 7' } })
  await waitFor(() => expect(cardCount()).toBe(1))

  // Typing replaces the address entry, so back goes to the page before the search.
  fireEvent.click(screen.getByRole('button', { name: 'Test back' }))
  await waitFor(() => expect(search).toHaveValue(''))
  await waitFor(() => expect(cardCount()).toBe(24))
})

it('typing a price adds no history entries', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))

  const lowest = screen.getByLabelText('Lowest price (₱)')
  fireEvent.change(lowest, { target: { value: '5' } })
  fireEvent.change(lowest, { target: { value: '50' } })
  fireEvent.change(lowest, { target: { value: '500' } })
  await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('min_price=500'))

  // One step back leaves the feed page entirely, so the address stays the first entry.
  fireEvent.click(screen.getByRole('button', { name: 'Test back' }))
  await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/browse?min_price=500'))
})

it('shows an error with Retry when the first load fails', async () => {
  filterSample.mockImplementationOnce(() => {
    throw new Error('offline')
  })
  renderFeed()

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the listings.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('keeps the cards and offers Retry when Load more fails', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  filterSample.mockImplementationOnce(() => {
    throw new Error('offline')
  })

  fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load more listings.')
  expect(cardCount()).toBe(24)
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('heading', { name: 'Thing 6' })).toBeInTheDocument()
  expect(cardCount()).toBe(30)
})

it('shows an error instead of old cards when a new filter fails to load', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  filterSample.mockImplementationOnce(() => {
    throw new Error('offline')
  })

  fireEvent.click(screen.getByRole('button', { name: 'Clothes' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the listings.')
  expect(screen.queryByRole('heading', { name: 'Thing 30' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(cardCount()).toBe(10))
})
