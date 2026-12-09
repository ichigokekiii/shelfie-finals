import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { startConversation } from '../api/conversations'
import { createPurchaseRequest } from '../api/purchaseRequests'
import { saveListing } from '../api/saves'
import AuthContext from '../auth/AuthContext'
import ListingPage from './ListingPage'

vi.mock('../api/conversations', () => ({ startConversation: vi.fn() }))
vi.mock('../api/purchaseRequests', () => ({ createPurchaseRequest: vi.fn() }))
vi.mock('../api/saves', () => ({ saveListing: vi.fn(), unsaveListing: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
})

// Adds a hidden listing next to the real sample data, to check it is never shown.
vi.mock('../sample/listings', async (importOriginal) => {
  const original = await importOriginal()
  const hidden = { ...original.sampleListings[0], id: 500, title: 'Hidden thing', status: 'hidden', is_owner: false }
  const noDate = { ...original.sampleListings[0], id: 501, title: 'No date thing', created_at: undefined }
  const badDate = { ...original.sampleListings[0], id: 502, title: 'Bad date thing', created_at: 'not a date' }
  return { ...original, sampleListings: [...original.sampleListings, hidden, noDate, badDate] }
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

it('shows the photo, price, condition, description, seller, location and status', () => {
  renderListing(1)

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
  expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'false')
})

it('tells the visitor when an item is sold', () => {
  renderListing(7)

  expect(screen.getByText(/Sold\. This item is no longer available/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ask to buy' })).not.toBeInTheDocument()
})

it('shows not found for an unknown id and for a hidden listing', () => {
  const unknown = renderListing(999)
  expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
  unknown.unmount()

  renderListing(500)
  expect(screen.getByRole('heading', { name: /not found/i })).toBeInTheDocument()
  expect(screen.queryByText('Hidden thing')).not.toBeInTheDocument()
})

it('gives the owner an Edit link and no buy buttons', () => {
  renderListing(13)

  expect(screen.getByRole('link', { name: 'Edit listing' })).toHaveAttribute('href', '/listings/13/edit')
  expect(screen.queryByRole('button', { name: 'Ask to buy' })).not.toBeInTheDocument()
})

it('never offers a guest the owner controls', () => {
  // Listing 13 has is_owner true in the sample data.
  renderListing(13, null)

  expect(screen.queryByRole('link', { name: 'Edit listing' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Log in to contact Dee' })).toHaveAttribute('href', '/login')
})

it('does not crash when the listed date is missing or invalid', () => {
  const missing = renderListing(501)
  expect(screen.getByRole('heading', { level: 1, name: 'No date thing' })).toBeInTheDocument()
  missing.unmount()

  renderListing(502)
  expect(screen.getByRole('heading', { level: 1, name: 'Bad date thing' })).toBeInTheDocument()
})

it('saves the listing from the Save button', async () => {
  saveListing.mockResolvedValue()
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Save' }))

  expect(screen.getByRole('button', { name: 'Saved' })).toBeInTheDocument()
  await waitFor(() => expect(saveListing).toHaveBeenCalledWith(1))
})

it('starts a chat with the seller and opens it', async () => {
  startConversation.mockResolvedValue({ id: 9 })
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Message seller' }))
  fireEvent.change(screen.getByLabelText('Message to Ana'), { target: { value: 'Is it still here?' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(await screen.findByText('Chat page')).toBeInTheDocument()
  expect(startConversation).toHaveBeenCalledWith(1, 'Is it still here?')
})

it('does not start a chat with an empty message', () => {
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Message seller' }))
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Write a message first')
  expect(startConversation).not.toHaveBeenCalled()
})

it('asks to buy once and then shows Request sent', async () => {
  createPurchaseRequest.mockResolvedValue({ id: 5 })
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  const sent = await screen.findByRole('button', { name: 'Request sent' })
  expect(sent).toBeDisabled()
  expect(createPurchaseRequest).toHaveBeenCalledTimes(1)
  expect(createPurchaseRequest).toHaveBeenCalledWith(1)
})

it('explains a 409 as sold or already requested', async () => {
  createPurchaseRequest.mockRejectedValue({ response: { status: 409 } })
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('This item is sold or you already sent a request.')
  expect(screen.queryByRole('button', { name: 'Request sent' })).not.toBeInTheDocument()
})

it('shows a general message when the request fails for another reason', async () => {
  createPurchaseRequest.mockRejectedValue(new Error('down'))
  renderListing(1)

  fireEvent.click(screen.getByRole('button', { name: 'Ask to buy' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send your request')
  expect(screen.getByRole('button', { name: 'Ask to buy' })).toBeEnabled()
})
