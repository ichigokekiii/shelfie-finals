import { beforeEach, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { updateProfile } from './profile'

vi.mock('../lib/api', () => ({ default: { post: vi.fn() } }))

beforeEach(() => {
  vi.clearAllMocks()
})

it('posts name and location as a PATCH in multipart form data and returns the user', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 4, name: 'Dee Cruz' } } })

  const user = await updateProfile({ name: 'Dee Cruz', location: 'Cebu', avatar: null })

  const [path, formData, config] = api.post.mock.calls[0]
  expect(path).toBe('/me/profile')
  expect(formData.get('_method')).toBe('PATCH')
  expect(formData.get('name')).toBe('Dee Cruz')
  expect(formData.get('location')).toBe('Cebu')
  expect(formData.has('avatar')).toBe(false)
  expect(config).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } })
  expect(user).toEqual({ id: 4, name: 'Dee Cruz' })
})

it('adds the avatar file only when one was picked', async () => {
  api.post.mockResolvedValue({ data: { data: {} } })
  const file = new File(['x'], 'me.png', { type: 'image/png' })

  await updateProfile({ name: 'Dee', location: '', avatar: file })

  expect(api.post.mock.calls[0][1].get('avatar')).toBe(file)
})
