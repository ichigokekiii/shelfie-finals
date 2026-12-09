import { beforeEach, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { getSaves, saveListing, unsaveListing } from './saves'

vi.mock('../lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('saves with POST and unsaves with DELETE', async () => {
  api.post.mockResolvedValue({ status: 204 })
  api.delete.mockResolvedValue({ status: 204 })

  await saveListing(5)
  await unsaveListing(5)

  expect(api.post).toHaveBeenCalledWith('/listings/5/save')
  expect(api.delete).toHaveBeenCalledWith('/listings/5/save')
})

it('gets one page of saved listings', async () => {
  api.get.mockResolvedValue({ data: { data: [{ id: 1 }], meta: { current_page: 2 } } })

  const result = await getSaves(2)

  expect(api.get).toHaveBeenCalledWith('/me/saves', { params: { page: 2 } })
  expect(result).toEqual({ data: [{ id: 1 }], meta: { current_page: 2 } })
})
