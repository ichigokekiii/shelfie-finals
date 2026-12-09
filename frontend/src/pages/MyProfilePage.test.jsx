import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getMyListings, markListingSold } from '../api/listings'
import { getMyPurchaseRequests, updatePurchaseRequest } from '../api/purchaseRequests'
import { getSaves } from '../api/saves'
import AuthContext from '../auth/AuthContext'
import MyListings from '../components/profile/MyListings'
import PurchaseRequests from '../components/profile/PurchaseRequests'
import { sampleMyListings, sampleSavedListings } from '../sample/profile'
import { samplePurchaseRequests } from '../sample/requests'
import MyProfilePage from './MyProfilePage'

vi.mock('../api/listings', () => ({ getMyListings: vi.fn(), markListingSold: vi.fn() }))
vi.mock('../api/purchaseRequests', () => ({ getMyPurchaseRequests: vi.fn(), updatePurchaseRequest: vi.fn() }))
vi.mock('../api/saves', () => ({ getSaves: vi.fn() }))

const onePage = (data) => ({ data, meta: { current_page: 1, last_page: 1 } })

const user = { id: 4, name: 'Dee', email: 'dee@example.com', location: 'Manila', avatar_url: null }

function renderAt(path) {
  return render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={[path]}>
        <MyProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  getMyListings.mockResolvedValue(onePage(sampleMyListings))
  getSaves.mockResolvedValue(onePage(sampleSavedListings))
  getMyPurchaseRequests.mockResolvedValue(samplePurchaseRequests)
})

it('shows the name and the listings tab', async () => {
  renderAt('/me/listings')
  expect(screen.getByRole('status')).toHaveTextContent('Loading')

  expect(screen.getByRole('heading', { level: 1, name: 'Dee' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Listings' })).toHaveAttribute('aria-current', 'page')
  expect(await screen.findByRole('link', { name: 'Edit Everyday backpack' })).toHaveAttribute('href', '/listings/13/edit')
  expect(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' })).toBeEnabled()
  expect(getMyListings).toHaveBeenCalled()
})

it('marks a listing as sold and hides its button', async () => {
  markListingSold.mockResolvedValue({ id: 13, status: 'sold' })
  renderAt('/me/listings')

  fireEvent.click(await screen.findByRole('button', { name: 'Mark Everyday backpack as sold' }))

  await waitFor(() => expect(markListingSold).toHaveBeenCalledWith(13))
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Mark Everyday backpack as sold' })).not.toBeInTheDocument(),
  )
})

it('keeps the button and shows an error when marking sold fails', async () => {
  markListingSold.mockRejectedValue(new Error('network'))
  renderAt('/me/listings')

  fireEvent.click(await screen.findByRole('button', { name: 'Mark Everyday backpack as sold' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not mark it as sold')
  expect(screen.getByRole('button', { name: 'Mark Everyday backpack as sold' })).toBeEnabled()
})

it('shows saved items on the saved tab', async () => {
  renderAt('/me/saved')

  expect(await screen.findByRole('heading', { name: 'Speckled ceramic mug' })).toBeInTheDocument()
})

it('shows an empty state when nothing is listed', async () => {
  getMyListings.mockResolvedValue(onePage([]))
  renderAt('/me/listings')

  expect(await screen.findByText('Nothing listed yet')).toBeInTheDocument()
})

it('shows an error with Retry when loading fails', async () => {
  getMyListings.mockRejectedValueOnce(new Error('network'))
  renderAt('/me/listings')

  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this tab.')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByRole('link', { name: 'Edit Everyday backpack' })).toBeInTheDocument()
})

it('loads the next page of listings', async () => {
  getMyListings
    .mockResolvedValueOnce({ data: [sampleMyListings[0]], meta: { current_page: 1, last_page: 2 } })
    .mockResolvedValueOnce({ data: [sampleMyListings[1]], meta: { current_page: 2, last_page: 2 } })
  renderAt('/me/listings')

  fireEvent.click(await screen.findByRole('button', { name: 'Load more' }))

  expect(await screen.findByRole('heading', { name: sampleMyListings[1].title })).toBeInTheDocument()
  expect(getMyListings).toHaveBeenLastCalledWith(2)
  expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
})

it('lets the seller accept an incoming request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 4, status: 'accepted' })
  renderAt('/me/requests')

  fireEvent.click(await screen.findByRole('button', { name: "Accept Ben's request" }))

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(4, 'accepted'))
  await waitFor(() => expect(screen.queryByRole('button', { name: "Accept Ben's request" })).not.toBeInTheDocument())
})

it('lets the seller decline an incoming request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 4, status: 'declined' })
  renderAt('/me/requests')

  fireEvent.click(await screen.findByRole('button', { name: "Decline Ben's request" }))

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(4, 'declined'))
})

it('lets the buyer cancel an outgoing request', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 2, status: 'cancelled' })
  renderAt('/me/requests')

  const cancel = (await screen.findAllByRole('button', { name: /^Cancel request for/ }))[0]
  fireEvent.click(cancel)

  await waitFor(() => expect(updatePurchaseRequest).toHaveBeenCalledWith(2, 'cancelled'))
  expect(await screen.findByText(/Cancelled/)).toBeInTheDocument()
})

it('shows the declined status to the buyer without buttons', async () => {
  renderAt('/me/requests')

  expect(await screen.findByText(/Declined/)).toBeInTheDocument()
})

it('says the item is no longer available on a 409', async () => {
  updatePurchaseRequest.mockRejectedValue({ response: { status: 409 } })
  renderAt('/me/requests')

  fireEvent.click(await screen.findByRole('button', { name: "Accept Ben's request" }))

  expect(await screen.findByRole('alert')).toHaveTextContent('This item is no longer available')
  expect(screen.getByRole('button', { name: "Accept Ben's request" })).toBeEnabled()
})

it('reloads the requests after a 409, so stale Waiting requests show their real status', async () => {
  const [ben, carla] = [samplePurchaseRequests.incoming[0], samplePurchaseRequests.incoming[1]]
  const waiting = { incoming: [ben, { ...carla, status: 'pending' }], outgoing: [] }
  const current = { incoming: [{ ...ben, status: 'declined' }, { ...carla, status: 'accepted' }], outgoing: [] }
  getMyPurchaseRequests.mockResolvedValueOnce(waiting).mockResolvedValue(current)
  updatePurchaseRequest.mockRejectedValue({ response: { status: 409 } })
  renderAt('/me/requests')

  fireEvent.click(await screen.findByRole('button', { name: "Accept Ben's request" }))

  expect(await screen.findByRole('alert')).toHaveTextContent('This item is no longer available')
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Accept / })).not.toBeInTheDocument())
  expect(screen.getByText(/Declined/)).toBeInTheDocument()
  expect(screen.getByText(/Accepted/)).toBeInTheDocument()
})

it('shows the email on the about tab', () => {
  renderAt('/me/about')

  expect(screen.getByText('dee@example.com')).toBeInTheDocument()
})

it('shows new listings and requests when the data changes', () => {
  const first = { id: 1, title: 'First thing', status: 'available', price_centavos: 100, image_url: '', is_owner: true, images: [], seller: { id: 4, name: 'Dee' }, condition: 'good', category: { name: 'Home' } }
  const second = { ...first, id: 2, title: 'Second thing' }
  const { rerender } = render(
    <MemoryRouter>
      <MyListings listings={[first]} />
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { name: 'First thing' })).toBeInTheDocument()

  rerender(
    <MemoryRouter>
      <MyListings listings={[second]} />
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { name: 'Second thing' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'First thing' })).not.toBeInTheDocument()

  const request = (id, name) => ({ id, status: 'pending', buyer: { name }, listing: { id: 1, title: 'X', price_centavos: 100, image_url: '' } })
  const view = render(
    <MemoryRouter>
      <PurchaseRequests incoming={[request(1, 'Ann')]} outgoing={[]} />
    </MemoryRouter>,
  )
  view.rerender(
    <MemoryRouter>
      <PurchaseRequests incoming={[request(2, 'Bob')]} outgoing={[]} />
    </MemoryRouter>,
  )
  expect(screen.getByRole('button', { name: "Accept Bob's request" })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: "Accept Ann's request" })).not.toBeInTheDocument()
})

it('reloads the requests after an accept, because the server declined the others', async () => {
  updatePurchaseRequest.mockResolvedValue({ id: 4, status: 'accepted' })
  renderAt('/me/requests')

  fireEvent.click(await screen.findByRole('button', { name: "Accept Ben's request" }))

  await waitFor(() => expect(getMyPurchaseRequests).toHaveBeenCalledTimes(2))
})

it('shows a grey box when a request listing has no image', async () => {
  const request = { ...samplePurchaseRequests.incoming[0], listing: { ...samplePurchaseRequests.incoming[0].listing, image_url: null } }
  getMyPurchaseRequests.mockResolvedValue({ incoming: [request], outgoing: [] })
  const { container } = renderAt('/me/requests')

  await screen.findByRole('button', { name: "Accept Ben's request" })
  expect(container.querySelector('li img')).toBeNull()
})

it('marks a hidden listing and does not offer Mark sold', async () => {
  const hidden = { ...sampleMyListings[0], is_hidden: true }
  getMyListings.mockResolvedValue(onePage([hidden]))
  renderAt('/me/listings')

  expect(await screen.findByText('Hidden by admin')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /as sold/ })).not.toBeInTheDocument()
})
