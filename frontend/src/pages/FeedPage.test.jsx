import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import FeedPage from './FeedPage'

it('searches and filters the listings, and can clear an empty result', () => {
  render(
    <AuthContext.Provider value={{ user: null, isLoading: false }}>
      <MemoryRouter>
        <FeedPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  const card = (name) => screen.queryByRole('heading', { name })
  const search = screen.getByRole('searchbox', { name: 'Search listings' })

  expect(screen.getByRole('heading', { level: 1, name: 'Browse listings' })).toBeInTheDocument()
  expect(card('Paperback book stack')).not.toBeInTheDocument() // sold

  fireEvent.click(screen.getByRole('button', { name: 'Gadgets' }))
  expect(card('Casio digital watch')).toBeInTheDocument()
  expect(card('Green track jacket')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Filters' }))
  fireEvent.change(screen.getByLabelText('Highest price (₱)'), { target: { value: '800' } })
  expect(card('Casio digital watch')).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('1 listing shown')

  fireEvent.change(search, { target: { value: 'zzz' } })
  expect(screen.getByRole('heading', { name: 'Nothing on this shelf yet' })).toBeInTheDocument()

  // The filter panel has its own "Clear filters", so there are two. The last is in the empty state.
  fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' }).at(-1))
  expect(card('Green track jacket')).toBeInTheDocument()
  expect(search).toHaveValue('')
})
