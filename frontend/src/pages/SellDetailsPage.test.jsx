import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { publishItems } from '../api/uploads'
import SellDetailsPage from './SellDetailsPage'

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))
vi.mock('../api/uploads')

beforeAll(() => {
  window.PointerEvent = class PointerEvent extends MouseEvent {}
})

beforeEach(() => {
  vi.resetAllMocks()
  let count = 0
  vi.stubGlobal('crypto', { randomUUID: () => `key-${++count}` })
})

// Shows what the page sent to /sell, so tests can check the Back button.
function Probe() {
  return <pre data-testid="probe">{JSON.stringify(useLocation().state)}</pre>
}

function renderPage(state) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/sell/details', state }]}>
      <Routes>
        <Route path="/sell/details" element={<SellDetailsPage />} />
        <Route path="/sell" element={<Probe />} />
        <Route path="/listings/:id" element={<p>Listing page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

function fill(title, price) {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: title } })
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Works well.' } })
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: '4' } })
  fireEvent.change(screen.getByLabelText('Price in pesos'), { target: { value: price } })
}

const hand = { id: 'hand-1', label: 'Drawn by hand', source: 'manual', box: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 } }

it('keeps edits when moving between items', () => {
  renderPage({ selectedIds: [20, 22] })

  expect(screen.getByRole('heading', { level: 1, name: 'New listing' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Publish all' })).toBeEnabled()

  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Denim jacket' } })
  fireEvent.click(screen.getByRole('button', { name: 'Next item' }))
  expect(screen.getByLabelText('Title')).toHaveValue('Kettle')

  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByLabelText('Title')).toHaveValue('Denim jacket')
})

it('adds the boxes drawn by hand after the found items', () => {
  renderPage({ selectedIds: [22, 'hand-1'], drawn: [hand] })

  expect(screen.getByRole('heading', { level: 2, name: 'Item 1 of 2: kettle' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Next item' }))
  expect(screen.getByRole('heading', { level: 2, name: 'Item 2 of 2: Drawn by hand' })).toBeInTheDocument()
  expect(screen.getByLabelText('Title')).toHaveValue('Drawn by hand')
})

it('sends the back button the ticks, drawn boxes, drafts and edited crops', () => {
  renderPage({ selectedIds: [20], drawn: [hand], drafts: {} })

  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Denim jacket' } })
  fireEvent.keyDown(screen.getByRole('application', { name: /crop box/i }), { key: 'ArrowRight' })
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))

  const state = JSON.parse(screen.getByTestId('probe').textContent)
  expect(state.selectedIds).toEqual([20])
  expect(state.drawn).toEqual([hand])
  expect(state.drafts[20].title).toBe('Denim jacket')
  expect(state.boxes[20].x).toBeCloseTo(0.07)
})

it('moves and resizes the crop box with the keyboard', async () => {
  publishItems.mockResolvedValue([{ id: 1, title: 'Jacket' }])
  renderPage({ selectedIds: [20] })
  const crop = screen.getByRole('application', { name: /crop box/i })

  fireEvent.keyDown(crop, { key: 'ArrowDown' })
  fireEvent.keyDown(crop, { key: 'ArrowRight', shiftKey: true })
  fill('Jacket', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await waitFor(() => expect(publishItems).toHaveBeenCalled())
  const box = publishItems.mock.calls[0][1][0].box
  expect(box.y).toBeCloseTo(0.27)
  expect(box.width).toBeCloseTo(0.332)
  expect(box.x).toBeCloseTo(0.05)
})

it('drags the crop box with a pointer and clamps it to the photo', async () => {
  publishItems.mockResolvedValue([{ id: 1, title: 'Jacket' }])
  renderPage({ selectedIds: [20] })
  const frame = screen.getByTestId('crop-frame')
  frame.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 })
  const crop = screen.getByRole('application', { name: /crop box/i })

  fireEvent.pointerDown(crop, { clientX: 100, clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(crop, { clientX: 900, clientY: -500, pointerId: 1 })
  fireEvent.pointerUp(crop, { clientX: 900, clientY: -500, pointerId: 1 })
  fill('Jacket', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await waitFor(() => expect(publishItems).toHaveBeenCalled())
  const box = publishItems.mock.calls[0][1][0].box
  expect(box.x + box.width).toBeCloseTo(1)
  expect(box.y).toBeCloseTo(0)
})

it('resizes with the corner handle', async () => {
  publishItems.mockResolvedValue([{ id: 1, title: 'Jacket' }])
  renderPage({ selectedIds: [20] })
  screen.getByTestId('crop-frame').getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 })
  const handle = screen.getByTestId('crop-handle')

  fireEvent.pointerDown(handle, { clientX: 100, clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(handle, { clientX: 140, clientY: 130, pointerId: 1 })
  fireEvent.pointerUp(handle, { clientX: 140, clientY: 130, pointerId: 1 })
  fill('Jacket', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await waitFor(() => expect(publishItems).toHaveBeenCalled())
  const box = publishItems.mock.calls[0][1][0].box
  expect(box.width).toBeCloseTo(0.312 + 0.1)
  expect(box.height).toBeCloseTo(0.5 + 0.1)
  expect(box.x).toBeCloseTo(0.05)
})

it('publishes found items with candidate_id and hand-drawn items without it', async () => {
  publishItems.mockResolvedValue([{ id: 31, title: 'Kettle' }, { id: 32, title: 'Mug' }])
  renderPage({ selectedIds: [22, 'hand-1'], drawn: [hand], upload: { id: 9, image_url: '/x.jpg', candidates: [
    { id: 22, label: 'kettle', source: 'qwen', box: { x: 0.5, y: 0.4, width: 0.2, height: 0.3 } },
  ] } })

  fill('Kettle', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Next item' }))
  fill('Mug', '90.5')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await waitFor(() => expect(publishItems).toHaveBeenCalledTimes(1))
  const [uploadId, items, key] = publishItems.mock.calls[0]
  expect(uploadId).toBe(9)
  expect(key).toBe('key-1')
  expect(items[0]).toEqual({
    candidate_id: 22,
    box: { x: 0.5, y: 0.4, width: 0.2, height: 0.3 },
    title: 'Kettle',
    description: 'Works well.',
    condition: 'good',
    price_centavos: 45000,
    category_id: 4,
  })
  expect(items[1]).not.toHaveProperty('candidate_id')
  expect(items[1].price_centavos).toBe(9050)
  expect(items[1].box).toEqual(hand.box)
})

it('sends one request when Publish all is clicked twice, and disables it while sending', async () => {
  let finish
  publishItems.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  renderPage({ selectedIds: [20] })
  fill('Jacket', '450')

  // Both clicks happen before React re-renders, so only the ref guard can stop the second one.
  const button = screen.getByRole('button', { name: 'Publish all' })
  act(() => {
    fireEvent.click(button)
    fireEvent.click(button)
  })

  expect(publishItems).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Publishing...' })).toBeDisabled()

  await act(async () => finish([{ id: 1, title: 'Jacket' }]))
})

it('reuses the same key when a network failure is retried', async () => {
  publishItems.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce([{ id: 1, title: 'Jacket' }])
  renderPage({ selectedIds: [20] })
  fill('Jacket', '450')

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await screen.findByRole('heading', { name: 'Published' })
  expect(publishItems.mock.calls[0][2]).toBe('key-1')
  expect(publishItems.mock.calls[1][2]).toBe('key-1')
})

it('shows a red badge on the item with a 422 and the message beside its field', async () => {
  publishItems.mockRejectedValue({
    response: { status: 422, data: { errors: { 'items.1.price_centavos': ['The price must be at least 1.'], 'items.1.title': ['Enter a title.'] } } },
  })
  renderPage({ selectedIds: [20, 22] })
  fill('Jacket', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Next item' }))
  fill('Kettle', '450')
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Fix the items marked')
  const item2 = screen.getByRole('button', { name: /Item 2.*needs fixing/i })
  expect(screen.getByRole('button', { name: 'Item 1: jacket' })).toBeInTheDocument()

  fireEvent.click(item2)
  expect(screen.getByText('The price must be at least 1.')).toBeInTheDocument()
  expect(screen.getByText('Enter a title.')).toBeInTheDocument()
  expect(screen.getByLabelText('Price in pesos')).toHaveAttribute('aria-invalid', 'true')

  // Typing in a field clears its message.
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Teapot' } })
  expect(screen.queryByText('Enter a title.')).not.toBeInTheDocument()
})

it('gets a new key after a 422, because the details are about to change', async () => {
  publishItems
    .mockRejectedValueOnce({ response: { status: 422, data: { errors: { 'items.0.title': ['Enter a title.'] } } } })
    .mockResolvedValueOnce([{ id: 1, title: 'Jacket' }])
  renderPage({ selectedIds: [20] })
  fill('Jacket', '450')

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))
  await screen.findByText('Enter a title.')
  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  await screen.findByRole('heading', { name: 'Published' })
  expect(publishItems.mock.calls[1][2]).toBe('key-2')
})

it('shows the Published screen with links to the new listings', async () => {
  publishItems.mockResolvedValue([{ id: 31, title: 'Kettle' }, { id: 32, title: 'Mug' }])
  renderPage({ selectedIds: [20] })
  fill('Kettle', '450')

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Published' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Kettle' })).toHaveAttribute('href', '/listings/31')
  expect(screen.getByRole('link', { name: 'Mug' })).toHaveAttribute('href', '/listings/32')
  expect(screen.getByRole('link', { name: 'Sell another photo' })).toHaveAttribute('href', '/sell')
})

it('shows box, candidate and whole-item errors on the item instead of only a badge', async () => {
  publishItems.mockRejectedValue({
    response: {
      status: 422,
      data: { errors: { 'items.0.box.x': ['The box must stay inside the photo.'], 'items.0.candidate_id': ['That item is not in this photo.'] } },
    },
  })
  renderPage({ selectedIds: [20] })
  fill('Jacket', '450')

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  expect(await screen.findByText(/The box must stay inside the photo\./)).toBeInTheDocument()
  expect(screen.getByText(/That item is not in this photo\./)).toBeInTheDocument()
})

it('shows an error that belongs to no item in the page message', async () => {
  publishItems.mockRejectedValue({
    response: { status: 422, data: { errors: { items: ['Pick at least one item.'] } } },
  })
  renderPage({ selectedIds: [20] })
  fill('Jacket', '450')

  fireEvent.click(screen.getByRole('button', { name: 'Publish all' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Pick at least one item.')
})
