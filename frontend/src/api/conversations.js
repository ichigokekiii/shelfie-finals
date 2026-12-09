import api from '../lib/api'

export async function getConversations() {
  const response = await api.get('/conversations')
  return response.data.data
}

// The conversation comes with its messages, oldest first.
export async function getConversation(id) {
  const response = await api.get(`/conversations/${id}`)
  return response.data.data
}

export async function sendMessage(conversationId, body) {
  const response = await api.post(`/conversations/${conversationId}/messages`, { body })
  return response.data.data
}

// The first message of a chat about a listing. The server reuses an existing chat with the same seller.
export async function startConversation(listingId, body) {
  const response = await api.post(`/listings/${listingId}/conversations`, { body })
  return response.data.data
}
