import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import Card from './Card'

const listing = {
  id: 7,
  title: 'Oak shelf',
  price_centavos: 125000000,
  status: 'sold',
  images: [{ url: '/shelf.jpg' }],
}

function renderCard(props) {
  render(
    <MemoryRouter>
      <Card listing={listing} {...props} />
    </MemoryRouter>,
  )
}

it('shows the photo, title, peso price and Sold tag', () => {
  renderCard()

  expect(screen.getByText('₱1,250,000')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Oak shelf' })).toHaveAttribute('src', '/shelf.jpg')
  expect(screen.getByRole('heading', { name: 'Oak shelf' })).toBeInTheDocument()
  expect(screen.getByText('Sold')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

it('shows a save button only when onToggleSave is given', () => {
  const handleToggle = vi.fn()
  renderCard({ isSaved: true, onToggleSave: handleToggle })

  const button = screen.getByRole('button', { name: 'Save Oak shelf' })
  expect(button).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(button)
  expect(handleToggle).toHaveBeenCalledWith(7)
})

it('shows the title in a placeholder when there is no photo', () => {
  renderCard({ listing: { ...listing, images: [] } })

  const placeholder = screen.getByRole('img', { name: 'Oak shelf' })
  expect(placeholder).not.toHaveAttribute('src')
  expect(placeholder).toHaveTextContent('Oak shelf')
})
