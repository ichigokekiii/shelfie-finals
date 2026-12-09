import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { detectItems, getUpload, uploadPhoto } from '../api/uploads'
import { sampleUpload } from '../sample/upload'
import SellPage from './SellPage'

vi.mock('../auth/useAuth', () => ({ default: () => ({ user: { id: 4, name: 'Dee' } }) }))
vi.mock('../api/uploads')

const detected = { ...sampleUpload, id: 9, status: 'detected' }

function renderPage(path = '/sell') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SellPage />
    </MemoryRouter>,
  )
}

function choose(file) {
  fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [file] } })
}

const goodFile = () => new File(['x'], 'shelf.jpg', { type: 'image/jpeg' })

beforeEach(() => {
  vi.resetAllMocks()
})

afterEach(() => {
  vi.useRealTimers()
})

it('starts with the upload area and no sample or demo shortcuts', () => {
  renderPage()

  expect(screen.getByRole('heading', { level: 1, name: 'Sell an item' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeEnabled()
  expect(screen.getByRole('link', { name: 'Add a single item by hand' })).toHaveAttribute('href', '/listings/new')
  expect(screen.queryByRole('button', { name: /sample photo/i })).not.toBeInTheDocument()
})

it('rejects a file that is not a JPEG or PNG without sending anything', () => {
  renderPage()

  choose(new File(['x'], 'shelf.gif', { type: 'image/gif' }))

  expect(screen.getByRole('alert')).toHaveTextContent('JPEG or PNG')
  expect(uploadPhoto).not.toHaveBeenCalled()
})

it('rejects a file over 10 MB without sending anything', () => {
  renderPage()
  const big = new File(['x'], 'shelf.jpg', { type: 'image/jpeg' })
  Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 })

  choose(big)

  expect(screen.getByRole('alert')).toHaveTextContent('10 MB')
  expect(uploadPhoto).not.toHaveBeenCalled()
})

it('uploads, detects and shows the outlines to pick from', async () => {
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/api/uploads/9/image', candidates: [] })
  detectItems.mockResolvedValue(detected)
  renderPage()

  choose(goodFile())

  expect(await screen.findByRole('heading', { level: 1, name: 'New listing' })).toBeInTheDocument()
  expect(detectItems).toHaveBeenCalledWith(9)
  expect(screen.getByText('4 of 4 selected')).toBeInTheDocument()
})

it('offers boxes by hand after 15 seconds of detecting', async () => {
  vi.useFakeTimers()
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/x.jpg', candidates: [] })
  detectItems.mockReturnValue(new Promise(() => {}))
  renderPage()

  choose(goodFile())
  await act(async () => {})
  expect(screen.getByText('Finding items in your photo')).toBeInTheDocument()

  await act(async () => {
    vi.advanceTimersByTime(14000)
  })
  expect(screen.queryByRole('button', { name: 'Draw boxes by hand' })).not.toBeInTheDocument()

  await act(async () => {
    vi.advanceTimersByTime(1000)
  })
  expect(screen.getByText(/taking longer than usual/i)).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Draw boxes by hand' }))

  // The selector opens with drawing already on and no found items.
  expect(screen.getByRole('button', { name: 'Stop drawing' })).toBeInTheDocument()
  expect(screen.getByText('0 of 0 selected')).toBeInTheDocument()
})

it('ignores a late detect answer after the seller chose to draw by hand', async () => {
  vi.useFakeTimers()
  let finish
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/x.jpg', candidates: [] })
  detectItems.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  renderPage()
  choose(goodFile())
  await act(async () => {})
  await act(async () => {
    vi.advanceTimersByTime(15000)
  })
  fireEvent.click(screen.getByRole('button', { name: 'Draw boxes by hand' }))

  await act(async () => finish(detected))

  expect(screen.getByText('0 of 0 selected')).toBeInTheDocument()
})

it('shows the failed state when detection answers 502', async () => {
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/x.jpg', candidates: [] })
  detectItems.mockRejectedValue({ response: { status: 502 } })
  renderPage()

  choose(goodFile())

  expect(await screen.findByRole('alert')).toHaveTextContent('could not look through your photo')
  expect(screen.getByRole('button', { name: 'Draw boxes by hand' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Upload a different photo' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Upload a different photo' }))
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument()
})

it('shows the nothing state when no items are found', async () => {
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/x.jpg', candidates: [] })
  detectItems.mockResolvedValue({ ...detected, candidates: [] })
  renderPage()

  choose(goodFile())

  expect(await screen.findByRole('heading', { level: 1, name: 'No items found' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Draw boxes by hand' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Upload a different photo' })).toBeInTheDocument()
})

it('shows the server message when the upload is refused', async () => {
  uploadPhoto.mockRejectedValue({ response: { status: 422, data: { errors: { photo: ['The photo is too large.'] } } } })
  renderPage()

  choose(goodFile())

  expect(await screen.findByRole('alert')).toHaveTextContent('The photo is too large.')
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument()
})

it('resumes an unfinished upload from the address', async () => {
  getUpload.mockResolvedValue(detected)

  renderPage('/sell?upload=9')

  await waitFor(() => expect(screen.getByText('4 of 4 selected')).toBeInTheDocument())
  expect(getUpload).toHaveBeenCalledWith('9')
})

it('ignores the old ?state= demo address', () => {
  renderPage('/sell?state=nothing')

  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument()
})

it('shows the photo from the upload image_url with its outlines', async () => {
  getUpload.mockResolvedValue(detected)

  renderPage('/sell?upload=9')

  const photo = await screen.findByRole('img', { name: /your photo/i })
  expect(photo).toHaveAttribute('src', detected.image_url)
})

it('detects again when the resumed upload was never detected', async () => {
  getUpload.mockResolvedValue({ ...detected, status: 'uploaded', candidates: [] })
  detectItems.mockResolvedValue(detected)

  renderPage('/sell?upload=9')

  await waitFor(() => expect(screen.getByText('4 of 4 selected')).toBeInTheDocument())
  expect(detectItems).toHaveBeenCalledWith(9)
})

it('shows the failed state for a resumed upload whose detection failed', async () => {
  getUpload.mockResolvedValue({ ...detected, status: 'detection_failed', candidates: [] })

  renderPage('/sell?upload=9')

  expect(await screen.findByRole('alert')).toHaveTextContent('could not look through your photo')
})

it('asks for a new photo when the resumed upload cannot be opened or is published', async () => {
  getUpload.mockRejectedValue({ response: { status: 403 } })

  renderPage('/sell?upload=9')

  expect(await screen.findByRole('alert')).toHaveTextContent('could not open that photo')
  expect(screen.getByRole('button', { name: 'Choose a photo' })).toBeInTheDocument()
})

it('restores ticks, drawn boxes and drafts when coming back from step 2', () => {
  const hand = { id: 'hand-1', label: 'Drawn by hand', source: 'manual', box: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 } }
  const state = {
    upload: detected,
    selectedIds: [20, 'hand-1'],
    drawn: [hand],
    drafts: { 20: { title: 'Denim jacket' } },
    boxes: { 20: { x: 0.06, y: 0.25, width: 0.3, height: 0.5 } },
  }
  function Probe() {
    return <pre data-testid="probe">{JSON.stringify(useLocation().state)}</pre>
  }
  render(
    <MemoryRouter initialEntries={[{ pathname: '/sell', state }]}>
      <Routes>
        <Route path="/sell" element={<SellPage />} />
        <Route path="/sell/details" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  )

  expect(screen.getByText('2 of 5 selected')).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: 'jacket' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: 'kettle' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: /drawn by hand/i })).toBeChecked()

  fireEvent.click(screen.getByRole('button', { name: 'Next' }))

  const sent = JSON.parse(screen.getByTestId('probe').textContent)
  expect(sent.selectedIds).toEqual([20, 'hand-1'])
  expect(sent.drawn).toEqual([hand])
  expect(sent.drafts).toEqual(state.drafts)
  expect(sent.boxes).toEqual(state.boxes)
  expect(sent.upload.id).toBe(9)
})

it('clears the 15 second timer when detecting is left', async () => {
  vi.useFakeTimers()
  uploadPhoto.mockResolvedValue({ id: 9, status: 'uploaded', image_url: '/x.jpg', candidates: [] })
  detectItems.mockReturnValue(new Promise(() => {}))
  renderPage()
  choose(goodFile())
  await act(async () => {})
  expect(vi.getTimerCount()).toBe(1)

  fireEvent.click(screen.getByRole('button', { name: 'Upload a different photo' }))

  expect(vi.getTimerCount()).toBe(0)
})
