import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getConversation, getConversations, sendMessage } from '../api/conversations'
import AuthContext from '../auth/AuthContext'
import { sampleConversations, sampleMessages } from '../sample/messages'
import ThreadPage from './ThreadPage'

vi.mock('../api/conversations', () => ({
  getConversation: vi.fn(),
  getConversations: vi.fn(),
  sendMessage: vi.fn(),
}))

const conversation = sampleConversations[0]
const messages = sampleMessages[7]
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
  getConversations.mockResolvedValue(sampleConversations)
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
