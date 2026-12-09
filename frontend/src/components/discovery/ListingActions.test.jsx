import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import AuthContext from '../../auth/AuthContext'
import ListingActions from './ListingActions'

vi.mock('../../api/conversations', () => ({ startConversation: vi.fn() }))
vi.mock('../../api/purchaseRequests', () => ({ createPurchaseRequest: vi.fn() }))
vi.mock('./SaveButton', () => ({ default: () => null }))

it('moves focus to the message box when Message seller opens it', () => {
  const listing = { id: 5, title: 'Lamp', status: 'available', is_owner: false, seller: { name: 'Bea' } }
  render(
    <AuthContext.Provider value={{ user: { id: 1 }, isLoading: false }}>
      <MemoryRouter>
        <ListingActions listing={listing} />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  fireEvent.click(screen.getByRole('button', { name: 'Message seller' }))

  expect(screen.getByLabelText('Message to Bea')).toHaveFocus()
})
