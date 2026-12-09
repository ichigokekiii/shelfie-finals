import api from '../lib/api'

// Files only travel in multipart form data, so the form values are packed into FormData.
export function buildListingFormData(values, { isEdit }) {
  const formData = new FormData()

  // PHP does not read files from a real PATCH, so an edit is a POST that says _method=PATCH.
  if (isEdit) {
    formData.append('_method', 'PATCH')
  }

  formData.append('title', values.title)
  formData.append('description', values.description)
  formData.append('condition', values.condition)
  // The form shows pesos. The server stores whole centavos.
  formData.append('price_centavos', String(Math.round(Number(values.price) * 100)))
  formData.append('category_id', values.categoryId)

  if (values.status) {
    formData.append('status', values.status)
  }
  if (values.photo) {
    formData.append('photo', values.photo)
  }

  return formData
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

export async function createListing(values) {
  const response = await api.post('/listings', buildListingFormData(values, { isEdit: false }), multipart)
  return response.data.data
}

export async function updateListing(id, values) {
  const response = await api.post(`/listings/${id}`, buildListingFormData(values, { isEdit: true }), multipart)
  return response.data.data
}

export async function deleteListing(id) {
  await api.delete(`/listings/${id}`)
}

export async function markListingSold(id) {
  const formData = new FormData()
  formData.append('_method', 'PATCH')
  formData.append('status', 'sold')

  const response = await api.post(`/listings/${id}`, formData, multipart)
  return response.data.data
}

// Reads. A list comes back as { data: [...], links, meta }, so the whole body is returned
// and the screen can read meta.current_page and meta.last_page for "Load more".
export async function getListings(params, page = 1) {
  const response = await api.get('/listings', { params: { ...params, page } })
  return response.data
}

export async function getListing(id) {
  const response = await api.get(`/listings/${id}`)
  return response.data.data
}

export async function getMyListings(page = 1) {
  const response = await api.get('/me/listings', { params: { page } })
  return response.data
}
