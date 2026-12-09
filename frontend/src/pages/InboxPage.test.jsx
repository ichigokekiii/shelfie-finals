import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getConversations } from '../api/conversations'
import AuthContext from '../auth/AuthContext'
import InboxPage from './InboxPage'

vi.mock('../api/conversations', () => ({ getConversations: vi.fn() }))

const listing = { id: 1, title: 'Green track jacket', price_centavos: 185000, status: 'available', image_url: 'https://img.test/jacket.jpg' }
const ana = { id: 2, name: 'Ana', location: null, avatar_url: null }
const ben = { id: 3, name: 'Ben', location: null, avatar_url: null }
const conversations = [
  { id: 7, listing, other_user: ana, last_message: { body: 'Yes, it is. Free to meet on Friday?', created_at: '2026-12-09T09:20:00Z' } },
  { id: 8, listing: { ...listing, id: 13, title: 'Canvas tote' }, other_user: ben, last_message: { body: 'Does a 15 inch laptop fit?', created_at: '2026-12-08T18:05:00Z' } },
]

function renderInbox() {
  render(
    <AuthContext.Provider value={{ user: { id: 4, name: 'Dee' }, isLoading: false }}>
      <MemoryRouter>
        <InboxPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  getConversations.mockResolvedValue(conversations)
})

it('lists the conversations from the server', async () => {
  renderInbox()

  expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: /Ana/ })).toHaveAttribute('href', '/messages/7')
  expect(screen.getByRole('link', { name: /Ben/ })).toHaveAttribute('href', '/messages/8')
  expect(getConversations).toHaveBeenCalledTimes(1)
})

it('shows a loading state and no sample chats before the server answers', () => {
  getConversations.mockReturnValue(new Promise(() => {}))
  renderInbox()

  expect(screen.getByRole('status')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Ana/ })).not.toBeInTheDocument()
  expect(screen.queryByText('No messages yet')).not.toBeInTheDocument()
})

it('shows the empty state with a link to browse', async () => {
  getConversations.mockResolvedValue([])
  renderInbox()

  expect(await screen.findByText('No messages yet')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Browse listings' })).toHaveAttribute('href', '/browse')
})

it('shows an error and loads again on retry', async () => {
  getConversations.mockRejectedValueOnce(new Error('down'))
  renderInbox()

  expect(await screen.findByText('Could not load your messages.')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Ana/ })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }))
  expect(await screen.findByRole('link', { name: /Ana/ })).toBeInTheDocument()
  await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(2))
})

it('copes with a chat that has no last message or picture', async () => {
  getConversations.mockResolvedValue([{ ...conversations[0], last_message: null, listing: { ...listing, image_url: null } }])
  renderInbox()

  expect(await screen.findByRole('link', { name: /Ana/ })).toBeInTheDocument()
})
