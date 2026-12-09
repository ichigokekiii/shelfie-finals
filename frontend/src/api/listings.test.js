import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../lib/api'
import {
  buildListingFormData,
  createListing,
  deleteListing,
  markListingSold,
  updateListing,
} from './listings'

vi.mock('../lib/api', () => ({
  default: { post: vi.fn(), delete: vi.fn() },
}))

const values = {
  title: 'Used calculator',
  description: 'Works fine',
  condition: 'good',
  price: '12.50',
  categoryId: '3',
  photo: null,
  status: 'available',
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('buildListingFormData', () => {
  it('converts 12.50 pesos to 1250 centavos', () => {
    const formData = buildListingFormData(values, { isEdit: false })

    expect(formData.get('price_centavos')).toBe('1250')
    expect(formData.get('title')).toBe('Used calculator')
    expect(formData.get('description')).toBe('Works fine')
    expect(formData.get('condition')).toBe('good')
    expect(formData.get('category_id')).toBe('3')
    expect(formData.has('user_id')).toBe(false)
  })

  it('adds _method=PATCH only when isEdit', () => {
    expect(buildListingFormData(values, { isEdit: true }).get('_method')).toBe('PATCH')
    expect(buildListingFormData(values, { isEdit: false }).has('_method')).toBe(false)
  })

  it('leaves photo out when null', () => {
    expect(buildListingFormData(values, { isEdit: false }).has('photo')).toBe(false)
  })

  it('adds the photo file when there is one', () => {
    const photo = new File(['x'], 'cover.png', { type: 'image/png' })

    const formData = buildListingFormData({ ...values, photo }, { isEdit: false })

    expect(formData.get('photo')).toBeInstanceOf(File)
  })
})

describe('listing calls', () => {
  it('createListing posts to /listings with multipart and returns data.data', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 7 } } })

    const result = await createListing(values)

    expect(api.post).toHaveBeenCalledWith('/listings', expect.any(FormData), multipart)
    expect(result).toEqual({ id: 7 })
  })

  it('updateListing posts to /listings/7 with _method', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 7 } } })

    const result = await updateListing(7, values)

    const [path, body] = api.post.mock.calls[0]
    expect(path).toBe('/listings/7')
    expect(body.get('_method')).toBe('PATCH')
    expect(result).toEqual({ id: 7 })
  })

  it('deleteListing calls DELETE /listings/7', async () => {
    api.delete.mockResolvedValue({ data: null })

    await deleteListing(7)

    expect(api.delete).toHaveBeenCalledWith('/listings/7')
  })

  it('markListingSold sends status=sold', async () => {
    api.post.mockResolvedValue({ data: { data: { id: 7, status: 'sold' } } })

    const result = await markListingSold(7)

    const [path, body] = api.post.mock.calls[0]
    expect(path).toBe('/listings/7')
    expect(body.get('_method')).toBe('PATCH')
    expect(body.get('status')).toBe('sold')
    expect(result.status).toBe('sold')
  })

  it('throws server errors untouched', async () => {
    const error = { response: { status: 422 } }
    api.post.mockRejectedValue(error)

    await expect(createListing(values)).rejects.toBe(error)
  })
})
