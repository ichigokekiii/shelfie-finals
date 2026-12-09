import api from '../lib/api'

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

// Step 1: send the photo. The new upload has no candidates yet.
export async function uploadPhoto(file) {
  const formData = new FormData()
  formData.append('photo', file)

  const response = await api.post('/uploads', formData, multipart)
  return response.data.data
}

// Asks the server to find the items. It can answer 502 when the detector fails.
export async function detectItems(uploadId) {
  const response = await api.post(`/uploads/${uploadId}/detect`)
  return response.data.data
}

// Used to resume an unfinished upload.
export async function getUpload(uploadId) {
  const response = await api.get(`/uploads/${uploadId}`)
  return response.data.data
}

// Step 2: publish every item at once. The Idempotency-Key lets the server ignore a repeated
// request, so a retry after a network failure cannot create the listings twice.
export async function publishItems(uploadId, items, idempotencyKey) {
  const response = await api.post(
    `/uploads/${uploadId}/publish`,
    { items },
    { headers: { 'Idempotency-Key': idempotencyKey } },
  )
  return response.data.data
}
