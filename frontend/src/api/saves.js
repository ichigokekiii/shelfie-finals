import api from '../lib/api'

// The server answers 204 and also accepts a save that already exists.
export async function saveListing(id) {
  await api.post(`/listings/${id}/save`)
}

export async function unsaveListing(id) {
  await api.delete(`/listings/${id}/save`)
}

// Returns the paginated body: { data: [Listing], meta, links }.
export async function getSaves(page = 1) {
  const response = await api.get('/me/saves', { params: { page } })
  return response.data
}
