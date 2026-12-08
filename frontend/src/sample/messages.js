import { sampleSellers } from './listings'
import listingSummary from './listingSummary'

const [ana, ben] = sampleSellers

// Like GET /conversations: newest message first.
export const sampleConversations = [
  {
    id: 7,
    listing: listingSummary(1),
    other_user: ana,
    last_message: { body: 'Yes, it is. Free to meet on Friday?', created_at: '2026-12-09T09:20:00Z' },
  },
  {
    id: 8,
    listing: listingSummary(13),
    other_user: ben,
    last_message: { body: 'Does a 15 inch laptop fit?', created_at: '2026-12-08T18:05:00Z' },
  },
]

// The messages of each conversation, looked up by conversation id. Oldest message first.
export const sampleMessages = {
  7: [
    { id: 30, body: 'Hi, is the jacket still there?', is_mine: true, created_at: '2026-12-09T09:05:00Z' },
    { id: 31, body: 'Yes, it is. Free to meet on Friday?', is_mine: false, created_at: '2026-12-09T09:20:00Z' },
  ],
  8: [{ id: 32, body: 'Does a 15 inch laptop fit?', is_mine: false, created_at: '2026-12-08T18:05:00Z' }],
}
