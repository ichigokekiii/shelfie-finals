import { beforeEach, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { createPurchaseRequest, getMyPurchaseRequests, updatePurchaseRequest } from './purchaseRequests'

vi.mock('../lib/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

beforeEach(() => {
  vi.clearAllMocks()
})

it('creates a request for a listing', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 9, status: 'pending' } } })

  const request = await createPurchaseRequest(13)

  expect(api.post).toHaveBeenCalledWith('/listings/13/purchase-requests')
  expect(request).toEqual({ id: 9, status: 'pending' })
})

it('gets incoming and outgoing requests', async () => {
  api.get.mockResolvedValue({ data: { data: { incoming: [{ id: 1 }], outgoing: [] } } })

  const requests = await getMyPurchaseRequests()

  expect(api.get).toHaveBeenCalledWith('/me/purchase-requests')
  expect(requests).toEqual({ incoming: [{ id: 1 }], outgoing: [] })
})

it('sends the new status for a request', async () => {
  api.patch.mockResolvedValue({ data: { data: { id: 4, status: 'accepted' } } })

  const request = await updatePurchaseRequest(4, 'accepted')

  expect(api.patch).toHaveBeenCalledWith('/purchase-requests/4', { status: 'accepted' })
  expect(request.status).toBe('accepted')
})
