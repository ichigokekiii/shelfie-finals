import { beforeEach, expect, it, vi } from 'vitest'
import api from '../lib/api'
import { getConversation, getConversations, sendMessage, startConversation } from './conversations'

vi.mock('../lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

it('gets the conversation list', async () => {
  api.get.mockResolvedValue({ data: { data: [{ id: 7 }] } })

  expect(await getConversations()).toEqual([{ id: 7 }])
  expect(api.get).toHaveBeenCalledWith('/conversations')
})

it('gets one conversation with its messages', async () => {
  api.get.mockResolvedValue({ data: { data: { id: 7, messages: [] } } })

  expect(await getConversation(7)).toEqual({ id: 7, messages: [] })
  expect(api.get).toHaveBeenCalledWith('/conversations/7')
})

it('sends a message and returns it', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 40, body: 'Hi' } } })

  expect(await sendMessage(7, 'Hi')).toEqual({ id: 40, body: 'Hi' })
  expect(api.post).toHaveBeenCalledWith('/conversations/7/messages', { body: 'Hi' })
})

it('starts a conversation about a listing', async () => {
  api.post.mockResolvedValue({ data: { data: { id: 9 } } })

  expect(await startConversation(3, 'Is it available?')).toEqual({ id: 9 })
  expect(api.post).toHaveBeenCalledWith('/listings/3/conversations', { body: 'Is it available?' })
})
