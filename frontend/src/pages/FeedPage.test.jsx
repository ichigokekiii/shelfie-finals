import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import AuthContext from '../auth/AuthContext'
import { getCategories } from '../api/categories'
import { getListings } from '../api/listings'
import FeedPage from './FeedPage'

vi.mock('../api/listings', () => ({ getListings: vi.fn() }))
vi.mock('../api/categories', () => ({ getCategories: vi.fn() }))

const categories = [
  { id: 1, name: 'Clothes', slug: 'clothes' },
  { id: 3, name: 'Gadgets', slug: 'gadgets' },
]

// 30 listings so the feed has two pages of 24. Titles are "Thing 1" to "Thing 30", newest first.
const seller = { id: 1, name: 'Ana', location: null, avatar_url: null }
const allListings = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  title: `Thing ${index + 1}`,
  description: '',
  condition: index % 2 === 0 ? 'good' : 'fair',
  price_centavos: (index + 1) * 10000,
  status: 'available',
  category: index < 10 ? categories[0] : categories[1],
  images: [],
  seller,
  is_owner: false,
  is_saved: false,
  created_at: `2026-11-${String(index + 1).padStart(2, '0')}T00:00:00Z`,
}))

// Stands in for the server: filters the 30 listings the way GET /listings does.
function fakeServer(params, page) {
  const { q = '', category = '', condition = '', min_price, max_price, sort = 'newest' } = params
  const matches = allListings
    .filter((listing) => !q || listing.title.toLowerCase().includes(q.toLowerCase()))
    .filter((listing) => !category || listing.category.slug === category)
    .filter((listing) => !condition || listing.condition === condition)
    .filter((listing) => min_price === undefined || listing.price_centavos >= min_price)
    .filter((listing) => max_price === undefined || listing.price_centavos <= max_price)
    .sort((first, second) => {
      if (sort === 'cheapest') return first.price_centavos - second.price_centavos
      if (sort === 'priciest') return second.price_centavos - first.price_centavos
      return second.created_at.localeCompare(first.created_at)
    })
  const start = (page - 1) * 24
  return Promise.resolve({
    data: matches.slice(start, start + 24),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(matches.length / 24)) },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  getListings.mockImplementation(fakeServer)
  getCategories.mockResolvedValue(categories)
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

it('loads the first 24 newest listings from the API', async () => {
  renderFeed()
  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Browse listings' })).toBeInTheDocument()
  expect(cardCount()).toBe(24)
  expect(getListings).toHaveBeenCalledWith({ sort: 'newest' }, 1)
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

  fireEvent.click(await screen.findByRole('button', { name: 'Clothes' }))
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
  expect(await screen.findByRole('heading', { name: 'No matches for these filters' })).toBeInTheDocument()
  expect(screen.queryByText('Nothing on this shelf yet')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.getByRole('searchbox', { name: 'Search listings' })).toHaveValue('')
  expect(screen.getByTestId('url')).toHaveTextContent(/^\/browse$/)
})

it('an empty feed with no filter keeps the friendly empty-shelf text and has no Clear filters button', async () => {
  getListings.mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1 } })
  renderFeed()

  expect(await screen.findByRole('heading', { name: 'Nothing on this shelf yet' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument()
})

it('keeps the filters from the address after a reload', async () => {
  renderFeed('/browse?category=gadgets&sort=priciest&q=thing')

  await screen.findByRole('heading', { name: 'Thing 30' })
  expect(screen.getByRole('searchbox', { name: 'Search listings' })).toHaveValue('thing')
  expect(await screen.findByRole('button', { name: 'Gadgets' })).toHaveAttribute('aria-pressed', 'true')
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

  fireEvent.click(await screen.findByRole('button', { name: 'Clothes' }))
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
  getListings.mockRejectedValueOnce(new Error('offline'))
  renderFeed()

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the listings.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('keeps the cards and offers Retry when Load more fails', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })
  getListings.mockRejectedValueOnce(new Error('offline'))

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
  getListings.mockRejectedValueOnce(new Error('offline'))

  fireEvent.click(await screen.findByRole('button', { name: 'Clothes' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the listings.')
  expect(screen.queryByRole('heading', { name: 'Thing 30' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(cardCount()).toBe(10))
})

it('builds the category tabs from the API, with All first', async () => {
  renderFeed()

  expect(await screen.findByRole('button', { name: 'Gadgets' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('button', { name: 'Books' })).not.toBeInTheDocument()
})

it('still shows the feed with only the All tab when categories fail to load', async () => {
  getCategories.mockRejectedValue(new Error('offline'))
  renderFeed()

  expect(await screen.findByRole('heading', { name: 'Thing 30' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('asks for the next page number when Load more is pressed', async () => {
  renderFeed()
  await screen.findByRole('heading', { name: 'Thing 30' })

  fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

  await waitFor(() => expect(getListings).toHaveBeenLastCalledWith({ sort: 'newest' }, 2))
})
