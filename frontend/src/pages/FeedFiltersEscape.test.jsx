import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import FeedPage from './FeedPage'

vi.mock('../api/categories', () => ({ getCategories: vi.fn().mockResolvedValue([]) }))
vi.mock('../api/listings', () => ({
  getListings: vi.fn().mockResolvedValue({ data: [], meta: { current_page: 1, last_page: 1 } }),
}))
vi.mock('../components/AppLayout', () => ({
  default: ({ search, children }) => <div>{search}{children}</div>,
}))

it('closes the Filters panel on Escape and returns focus to the Filters button', async () => {
  render(<MemoryRouter><FeedPage /></MemoryRouter>)
  const button = screen.getByRole('button', { name: 'Filters' })
  fireEvent.click(button)
  const condition = screen.getByLabelText('Condition')
  condition.focus()

  fireEvent.keyDown(condition, { key: 'Escape' })

  expect(screen.queryByLabelText('Condition')).not.toBeInTheDocument()
  expect(button).toHaveFocus()
  expect(button).toHaveAttribute('aria-expanded', 'false')
  await screen.findByText('Nothing on this shelf yet')
})
