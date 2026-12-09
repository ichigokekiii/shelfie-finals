import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { getConversations } from '../api/conversations'
import AuthContext from '../auth/AuthContext'
import { sampleConversations } from '../sample/messages'
import InboxPage from './InboxPage'

vi.mock('../api/conversations', () => ({ getConversations: vi.fn() }))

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
  getConversations.mockResolvedValue(sampleConversations)
})

it('lists the conversations', async () => {
  renderInbox()

  expect(screen.getByRole('heading', { level: 1, name: 'Messages' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Ana/ })).toHaveAttribute('href', '/messages/7')
  await waitFor(() => expect(getConversations).toHaveBeenCalledTimes(1))
})

it('shows what the server returns', async () => {
  getConversations.mockResolvedValue([{ ...sampleConversations[1], id: 21 }])
  renderInbox()

  await waitFor(() => expect(screen.queryByRole('link', { name: /Ana/ })).not.toBeInTheDocument())
  expect(screen.getByRole('link', { name: /Ben/ })).toHaveAttribute('href', '/messages/21')
})

it('shows the empty state when there are no conversations', async () => {
  getConversations.mockResolvedValue([])
  renderInbox()

  expect(await screen.findByText('No messages yet')).toBeInTheDocument()
})

it('keeps the list when the server cannot be reached', async () => {
  getConversations.mockRejectedValue(new Error('down'))
  renderInbox()

  await waitFor(() => expect(getConversations).toHaveBeenCalled())
  expect(screen.getByRole('link', { name: /Ana/ })).toBeInTheDocument()
})
