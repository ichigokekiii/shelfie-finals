import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getConversation, getConversations, sendMessage } from '../api/conversations'
import AuthContext from '../auth/AuthContext'
import ThreadPage from './ThreadPage'

vi.mock('../api/conversations', () => ({
  getConversation: vi.fn(),
  getConversations: vi.fn(),
  sendMessage: vi.fn(),
}))

const listing = { id: 1, title: 'Green track jacket', price_centavos: 185000, status: 'available', image_url: 'https://img.test/jacket.jpg' }
const ana = { id: 2, name: 'Ana', location: null, avatar_url: null }
const ben = { id: 3, name: 'Ben', location: null, avatar_url: null }
const conversations = [
  { id: 7, listing, other_user: ana, last_message: { body: 'Yes, it is. Free to meet on Friday?', created_at: '2026-12-09T09:20:00Z' } },
  { id: 8, listing: { ...listing, id: 13, title: 'Canvas tote' }, other_user: ben, last_message: { body: 'Does a 15 inch laptop fit?', created_at: '2026-12-08T18:05:00Z' } },
]
const conversation = conversations[0]
const messages = [
  { id: 30, body: 'Hi, is the jacket still there?', is_mine: true, created_at: '2026-12-09T09:05:00Z' },
  { id: 31, body: 'Yes, it is. Free to meet on Friday?', is_mine: false, created_at: '2026-12-09T09:20:00Z' },
]
const scrollIntoView = vi.fn()

function renderAt(path) {
  return render(
    <AuthContext.Provider value={{ user: { id: 4, name: 'Dee' }, isLoading: false }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/messages/:id" element={<ThreadPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

// Runs the clock forward and lets the finished requests update the screen.
async function tick(ms) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

function setHidden(value) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  Element.prototype.scrollIntoView = scrollIntoView
  getConversation.mockResolvedValue({ ...conversation, messages })
  getConversations.mockResolvedValue(conversations)
})

afterEach(() => {
  setHidden(false)
  vi.useRealTimers()
})

it('shows the chat header with the listing summary and a way back', async () => {
  renderAt('/messages/7')
  await tick(0)

  expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  expect(screen.getByText('Green track jacket')).toBeInTheDocument()
  expect(screen.getByText('₱1,850')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'View listing' })).toHaveAttribute('href', '/listings/1')
  expect(screen.getByRole('link', { name: 'Back to messages' })).toHaveAttribute('href', '/messages')
  expect(screen.getByText('Hi, is the jacket still there?')).toBeInTheDocument()
})

it('asks for the chat every 5 seconds', async () => {
  renderAt('/messages/7')
  await tick(0)
  expect(getConversation).toHaveBeenCalledTimes(1)
  expect(getConversation).toHaveBeenCalledWith('7')

  await tick(4999)
  expect(getConversation).toHaveBeenCalledTimes(1)
  await tick(1)
  expect(getConversation).toHaveBeenCalledTimes(2)
  await tick(5000)
  expect(getConversation).toHaveBeenCalledTimes(3)
})

it('stops asking after the page is left', async () => {
  const { unmount } = renderAt('/messages/7')
  await tick(0)
  unmount()

  await tick(20000)

  expect(getConversation).toHaveBeenCalledTimes(1)
})

it('does not ask while the tab is hidden and catches up when it is shown', async () => {
  renderAt('/messages/7')
  await tick(0)
  setHidden(true)

  await tick(15000)
  expect(getConversation).toHaveBeenCalledTimes(1)

  setHidden(false)
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  expect(getConversation).toHaveBeenCalledTimes(2)
})

it('shows a new message, scrolls to it and keeps what the user typed', async () => {
  renderAt('/messages/7')
  await tick(0)
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Half a sentence' } })
  scrollIntoView.mockClear()

  const reply = { id: 33, body: 'Also, I can lower the price.', is_mine: false, created_at: '2026-12-09T10:00:00Z' }
  getConversation.mockResolvedValue({ ...conversation, messages: [...messages, reply] })
  await tick(5000)

  expect(screen.getByText('Also, I can lower the price.')).toBeInTheDocument()
  expect(scrollIntoView).toHaveBeenCalled()
  expect(screen.getByLabelText('Message')).toHaveValue('Half a sentence')
})

it('shows text as text, never as HTML', async () => {
  const tricky = { id: 34, body: '<b>bold</b>', is_mine: false, created_at: '2026-12-09T10:00:00Z' }
  getConversation.mockResolvedValue({ ...conversation, messages: [...messages, tricky] })
  renderAt('/messages/7')
  await tick(0)

  expect(screen.getByText('<b>bold</b>')).toBeInTheDocument()
  expect(document.querySelector('ol b')).toBeNull()
})

it('sends a message and shows it', async () => {
  sendMessage.mockResolvedValue({ id: 40, body: 'Friday works', is_mine: true, created_at: '2026-12-09T10:05:00Z' })
  renderAt('/messages/7')
  await tick(0)

  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Friday works' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  })

  expect(sendMessage).toHaveBeenCalledWith('7', 'Friday works')
  expect(screen.getByText('Friday works')).toBeInTheDocument()
  expect(screen.getByLabelText('Message')).toHaveValue('')
})

it('does not send an empty message or one over 2000 characters', async () => {
  renderAt('/messages/7')
  await tick(0)

  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'a'.repeat(2001) } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))

  expect(sendMessage).not.toHaveBeenCalled()
})

it('shows the not-found page when the server says 404 for a chat', async () => {
  getConversation.mockRejectedValue({ response: { status: 404 } })
  renderAt('/messages/999')
  await tick(0)

  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
})

it('keeps a just-sent message when a poll that started before the send answers late', async () => {
  const sent = { id: 40, body: 'Friday works', is_mine: true, created_at: '2026-12-09T10:05:00Z' }
  sendMessage.mockResolvedValue(sent)
  renderAt('/messages/7')
  await tick(0)

  // The next poll is slow and its answer does not include the new message.
  let answerPoll
  getConversation.mockReturnValueOnce(new Promise((resolve) => { answerPoll = resolve }))
  await tick(5000)

  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Friday works' } })
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
  })
  expect(screen.getByText('Friday works')).toBeInTheDocument()

  await act(async () => {
    answerPoll({ ...conversation, messages })
  })

  expect(screen.getByText('Friday works')).toBeInTheDocument()
})

it('shows the not-found page when the server says 403 for a chat', async () => {
  getConversation.mockRejectedValue({ response: { status: 403 } })
  renderAt('/messages/5')
  await tick(0)

  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
})

it('shows a loading spinner first and no sample chat', async () => {
  getConversation.mockReturnValue(new Promise(() => {}))
  renderAt('/messages/7')

  expect(screen.getByRole('status')).toBeInTheDocument()
  expect(screen.queryByText('Ana')).not.toBeInTheDocument()
})

it('shows an error with a retry when the first load fails', async () => {
  getConversation.mockRejectedValueOnce(new Error('down'))
  renderAt('/messages/7')
  await tick(0)
  expect(screen.getByText('Could not load this chat.')).toBeInTheDocument()

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /try again|retry/i }))
  })
  await tick(0)
  expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
})

it('does not show the empty inbox message beside the chat while the list loads', async () => {
  getConversations.mockReturnValue(new Promise(() => {}))
  renderAt('/messages/7')
  await tick(0)

  expect(screen.queryByText('No messages yet')).not.toBeInTheDocument()
})

it('shows the conversation list beside the chat', async () => {
  renderAt('/messages/7')
  await tick(0)

  expect(screen.getByRole('link', { name: /Ben/ })).toHaveAttribute('href', '/messages/8')
})
