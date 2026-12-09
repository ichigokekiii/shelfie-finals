import { beforeEach, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { detectItems, getUpload, publishItems, uploadPhoto } from './uploads'

vi.mock('../lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('uploads the photo as multipart form data and returns the upload', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 5, status: 'uploaded' } } })
  const file = new File(['x'], 'shelf.jpg', { type: 'image/jpeg' })

  const upload = await uploadPhoto(file)

  const [path, body, config] = api.post.mock.calls[0]
  expect(path).toBe('/uploads')
  expect(body.get('photo')).toBe(file)
  expect(config.headers['Content-Type']).toBe('multipart/form-data')
  expect(upload).toEqual({ id: 5, status: 'uploaded' })
})

it('detects items and gets an upload by id', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 5, candidates: [] } } })
  api.get.mockResolvedValue({ data: { data: { id: 5, status: 'detected' } } })

  expect(await detectItems(5)).toEqual({ id: 5, candidates: [] })
  expect(await getUpload(5)).toEqual({ id: 5, status: 'detected' })

  expect(api.post).toHaveBeenCalledWith('/uploads/5/detect')
  expect(api.get).toHaveBeenCalledWith('/uploads/5')
})

it('publishes the items with the Idempotency-Key header', async () => {
  api.post.mockResolvedValue({ data: { data: [{ id: 1 }] } })
  const items = [{ title: 'Kettle' }]

  const listings = await publishItems(5, items, 'key-1')

  expect(api.post).toHaveBeenCalledWith('/uploads/5/publish', { items }, { headers: { 'Idempotency-Key': 'key-1' } })
  expect(listings).toEqual([{ id: 1 }])
})
