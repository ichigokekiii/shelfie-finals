import api from '../lib/api'

export async function createPurchaseRequest(listingId) {
  const response = await api.post(`/listings/${listingId}/purchase-requests`)
  return response.data.data
}

// Returns { incoming, outgoing }.
export async function getMyPurchaseRequests() {
  const response = await api.get('/me/purchase-requests')
  return response.data.data
}

// The seller sends 'accepted' or 'declined'. The buyer sends 'cancelled'.
export async function updatePurchaseRequest(id, status) {
  const response = await api.patch(`/purchase-requests/${id}`, { status })
  return response.data.data
}
