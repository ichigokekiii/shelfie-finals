import api from '../lib/api'

// A photo only travels in multipart form data. PHP does not read files from a real PATCH,
// so this is a POST that says _method=PATCH.
export async function updateProfile(values) {
  const formData = new FormData()
  formData.append('_method', 'PATCH')
  formData.append('name', values.name)
  formData.append('location', values.location)

  if (values.avatar) {
    formData.append('avatar', values.avatar)
  }

  const response = await api.post('/me/profile', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data.data
}

// A public seller profile: { data: PublicUser, listings: [Listing] }, their available listings.
export async function getPublicProfile(userId) {
  const response = await api.get(`/users/${userId}`)
  return response.data
}
