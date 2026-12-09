import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { markListingSold } from '../api/listings'
import { updatePurchaseRequest } from '../api/purchaseRequests'
import AuthContext from '../auth/AuthContext'
import MyProfilePage from './MyProfilePage'

vi.mock('../api/listings', () => ({ markListingSold: vi.fn() }))
vi.mock('../api/purchaseRequests', () => ({ updatePurchaseRequest: vi.fn() }))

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

beforeEach(() => {
  vi.clearAllMocks()
})

it('shows the name and the listings tab', () => {
  renderAt('/me/listings')

  expect(screen.getByRole('heading', { level: 1, name: 'Dee' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Listings' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('link', { name: 'Edit Everyday backpack' })).toHaveAttribute('href', '/listings/13/edit')
  expect(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' })).toBeEnabled()
})

it('marks a listing as sold and hides its button', async () => {
  markListingSold.mockResolvedValue({ id: 13, status: 'sold' })
  renderAt('/me/listings')

  fireEvent.click(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' }))

  await waitFor(() => expect(markListingSold).toHaveBeenCalledWith(13))
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Mark Everyday backpack as sold' })).not.toBeInTheDocument(),
  )
})

it('keeps the button and shows an error when marking sold fails', async () => {
  markListingSold.mockRejectedValue(new Error('network'))
  renderAt('/me/listings')

  fireEvent.click(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not mark it as sold')
  expect(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' })).toBeEnabled()
})

it('shows saved items on the saved tab', () => {
  renderAt('/me/saved')

  expect(screen.getByRole('heading', { name: 'Speckled ceramic mug' })).toBeInTheDocument()
})

it('lets the seller accept an incoming request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 4, status: 'accepted' })
  renderAt('/me/requests')

  fireEvent.click(screen.getByRole('button', { name: "Accept Ben's request" }))

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(4, 'accepted'))
  await waitFor(() => expect(screen.queryByRole('button', { name: "Accept Ben's request" })).not.toBeInTheDocument())
})

it('lets the seller decline an incoming request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 4, status: 'declined' })
  renderAt('/me/requests')

  fireEvent.click(screen.getByRole('button', { name: "Decline Ben's request" }))

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(4, 'declined'))
})

it('lets the buyer cancel an outgoing request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 2, status: 'cancelled' })
  renderAt('/me/requests')

  const cancel = screen.getAllByRole('button', { name: /^Cancel request for/ })[0]
  fireEvent.click(cancel)

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(2, 'cancelled'))
  expect(await screen.findByText(/Cancelled/)).toBeInTheDocument()
})

it('shows the declined status to the buyer without buttons', () => {
  renderAt('/me/requests')

  expect(screen.getByText(/Declined/)).toBeInTheDocument()
})

it('says the item is no longer available on a 409', async () => {
  updatePurchaseRequest.mockRejectedValue({ response: { status: 409 } })
  renderAt('/me/requests')

  fireEvent.click(screen.getByRole('button', { name: "Accept Ben's request" }))

  expect(await screen.findByRole('alert')).toHaveTextContent('This item is no longer available')
  expect(screen.getByRole('button', { name: "Accept Ben's request" })).toBeEnabled()
})

it('shows the email on the about tab', () => {
  renderAt('/me/about')

  expect(screen.getByText('dee@example.com')).toBeInTheDocument()
})
