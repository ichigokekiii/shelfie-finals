import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { getCategories } from './categories'
import { getListing, getListings, getMyListings } from './listings'
import { getPublicProfile } from './profile'

vi.mock('../lib/api', () => ({ default: { get: vi.fn() } }))

describe('read api functions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('getListings sends the filters and the page and returns the whole body', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }], meta: { last_page: 2 } } })
    const body = await getListings({ q: 'camera' }, 2)
    expect(api.get).toHaveBeenCalledWith('/listings', { params: { q: 'camera', page: 2 } })
    expect(body.meta.last_page).toBe(2)
  })

  it('getListing returns the listing inside data', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 7 } } })
    expect(await getListing(7)).toEqual({ id: 7 })
    expect(api.get).toHaveBeenCalledWith('/listings/7')
  })

  it('getMyListings asks for the page', async () => {
    api.get.mockResolvedValue({ data: { data: [] } })
    await getMyListings(3)
    expect(api.get).toHaveBeenCalledWith('/me/listings', { params: { page: 3 } })
  })

  it('getCategories returns the list', async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: 1 }] } })
    expect(await getCategories()).toEqual([{ id: 1 }])
  })

  it('getPublicProfile returns the profile and listings', async () => {
    api.get.mockResolvedValue({ data: { data: { id: 2 }, listings: [] } })
    const body = await getPublicProfile(2)
    expect(body.data.id).toBe(2)
    expect(body.listings).toEqual([])
    expect(api.get).toHaveBeenCalledWith('/users/2')
  })
})
