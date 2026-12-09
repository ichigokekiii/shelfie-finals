import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { startConversation } from '../api/conversations'
import { createPurchaseRequest } from '../api/purchaseRequests'
import { saveListing } from '../api/saves'
import AuthContext from '../auth/AuthContext'
import { getListing } from '../api/listings'
import { sampleListings } from '../sample/listings'
import ListingPage from './ListingPage'

vi.mock('../api/listings', () => ({ getListing: vi.fn() }))
vi.mock('../api/conversations', () => ({ startConversation: vi.fn() }))
vi.mock('../api/purchaseRequests', () => ({ createPurchaseRequest: vi.fn() }))
vi.mock('../api/saves', () => ({ saveListing: vi.fn(), unsaveListing: vi.fn() }))

// The sample data is only used as test fixtures. getListing stands in for the server.
function fakeServer(id) {
  const listing = sampleListings.find((item) => item.id === Number(id))
  if (!listing) return Promise.reject({ response: { status: 404 } })
  return Promise.resolve(listing)
}

beforeEach(() => {
  vi.clearAllMocks()
  getListing.mockImplementation(fakeServer)
})

function renderListing(id, user = { id: 4, name: 'Dee' }) {
  return render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={[`/listings/${id}`]}>
        <Routes>
          <Route path="/listings/:id" element={<ListingPage />} />
          <Route path="/messages/:id" element={<p>Chat page</p>} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows the photo, price, condition, description, seller, location and status', async () => {
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  expect(screen.getByRole('heading', { level: 1, name: 'Green track jacket' })).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Green track jacket' })).toBeInTheDocument()
  expect(screen.getByText('₱1,850')).toBeInTheDocument()
  expect(screen.getByText(/Condition: Good/)).toBeInTheDocument()
  expect(screen.getByText('Medium size, worn a few times.')).toBeInTheDocument()
  expect(screen.getByText('Ana')).toBeInTheDocument()
  expect(screen.getByText('Manila')).toBeInTheDocument()
  expect(screen.getByText('Available')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '/users/1')
  expect(screen.getByRole('button', { name: 'Ask to buy' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Message seller' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Save Green track jacket' })).toHaveAttribute('aria-pressed', 'false')
})

it('tells the visitor when an item is sold', async () => {
  renderListing(7)
  await screen.findByText(/Sold\. This item is no longer available/)

  expect(screen.getByText(/Sold\. This item is no longer available/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ask to buy' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Message seller' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse other items' })).toBeInTheDocument()
})

it('shows a spinner while the listing loads', () => {
  getListing.mockReturnValue(new Promise(() => {}))
  renderListing(1)

  expect(screen.getByRole('status')).toHaveTextContent('Loading')
})

it('shows not found when the API answers 404 (unknown, hidden, sold, deleted or blocked seller)', async () => {
  renderListing(999)

  expect(await screen.findByRole('heading', { name: /not found/i })).toBeInTheDocument()
  expect(getListing).toHaveBeenCalledWith('999')
})

it('tells the owner when an admin hid the listing', async () => {
  getListing.mockResolvedValue({ ...sampleListings[0], is_owner: true, is_hidden: true })
  renderListing(1)

  expect(await screen.findByText(/hidden by an admin and is not visible to the public/)).toBeInTheDocument()
  expect(screen.getByText('Hidden')).toBeInTheDocument()
})

it('shows no hidden banner for a normal listing', async () => {
  renderListing(1)

  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })
  expect(screen.queryByText(/hidden by an admin/)).not.toBeInTheDocument()
})

it('shows an error with Retry when the load fails for another reason', async () => {
  getListing.mockRejectedValueOnce(new Error('offline'))
  renderListing(1)

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this listing.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })).toBeInTheDocument()
})

it('gives the owner an Edit link and no buy buttons', async () => {
  renderListing(13)

  expect(await screen.findByRole('link', { name: 'Edit listing' })).toHaveAttribute('href', '/listings/13/edit')
  expect(screen.queryByRole('button', { name: 'Ask to buy' })).not.toBeInTheDocument()
})

it('never offers a guest the owner controls', async () => {
  // Listing 13 has is_owner true in the sample data.
  renderListing(13, null)

  expect(screen.queryByRole('link', { name: 'Edit listing' })).not.toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Log in to contact Dee' })).toHaveAttribute('href', '/login')
})

it('does not crash when the listed date is missing or invalid', async () => {
  getListing.mockResolvedValue({ ...sampleListings[0], title: 'No date thing', created_at: undefined })
  const missing = renderListing(1)
  expect(await screen.findByRole('heading', { level: 1, name: 'No date thing' })).toBeInTheDocument()
  missing.unmount()

  getListing.mockResolvedValue({ ...sampleListings[0], title: 'Bad date thing', created_at: 'not a date' })
  renderListing(1)
  expect(await screen.findByRole('heading', { level: 1, name: 'Bad date thing' })).toBeInTheDocument()
})

it('saves the listing from the Save button', async () => {
  saveListing.mockResolvedValue()
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Save Green track jacket' }))

  expect(screen.getByRole('button', { name: 'Remove Green track jacket from saved' })).toBeInTheDocument()
  await waitFor(() => expect(saveListing).toHaveBeenCalledWith(1))
})

it('starts a chat with the seller and opens it', async () => {
  startConversation.mockResolvedValue({ id: 9 })
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Message seller' }))
  fireEvent.change(screen.getByLabelText('Message to Ana'), { target: { value: 'Is it still here?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(await screen.findByText('Chat page')).toBeInTheDocument()
  expect(startConversation).toHaveBeenCalledWith(1, 'Is it still here?')
})

it('does not start a chat with an empty message', async () => {
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Message seller' }))
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Write a message first')
  expect(startConversation).not.toHaveBeenCalled()
})

it('asks to buy once and then shows Request sent', async () => {
  createPurchaseRequest.mockResolvedValue({ id: 5 })
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  const sent = await screen.findByRole('button', { name: 'Request sent' })
  expect(sent).toBeDisabled()
  expect(createPurchaseRequest).toHaveBeenCalledTimes(1)
  expect(createPurchaseRequest).toHaveBeenCalledWith(1)
})

it('explains a 409 as sold or already requested', async () => {
  createPurchaseRequest.mockRejectedValue({ response: { status: 409 } })
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('This item is sold or you already sent a request.')
  expect(screen.queryByRole('button', { name: 'Request sent' })).not.toBeInTheDocument()
})

it('shows a general message when the request fails for another reason', async () => {
  createPurchaseRequest.mockRejectedValue(new Error('down'))
  renderListing(1)
  await screen.findByRole('heading', { level: 1, name: 'Green track jacket' })

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send your request')
  expect(screen.getByRole('button', { name: 'Ask to buy' })).toBeEnabled()
})
