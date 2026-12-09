import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { createListing, deleteListing, markListingSold, updateListing } from '../../api/listings'
import { sampleCategories } from '../../sample/categories'
import { sampleListings } from '../../sample/listings'
import ListingForm from './ListingForm'

vi.mock('../../api/listings', () => ({
  createListing: vi.fn(),
  updateListing: vi.fn(),
  deleteListing: vi.fn(),
  markListingSold: vi.fn(),
}))

// Listing 13 belongs to the sample signed-in person and costs 700 pesos.
const ownListing = sampleListings.find((item) => item.id === 13)
const photo = new File(['x'], 'cover.png', { type: 'image/png' })

function renderForm(props = {}) {
  const onSaved = vi.fn()
  const onDeleted = vi.fn()
  render(
    <MemoryRouter>
      <ListingForm categories={sampleCategories} listing={null} onSaved={onSaved} onDeleted={onDeleted} {...props} />
    </MemoryRouter>,
  )
  return { onSaved, onDeleted }
}

function fillNewForm() {
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Used calculator' } })
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Works fine' } })
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: '5' } })
  fireEvent.change(screen.getByLabelText('Price in pesos'), { target: { value: '12.5' } })
  fireEvent.change(screen.getByLabelText(/^Photo/), { target: { files: [photo] } })
}

beforeEach(() => {
  vi.resetAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})

it('shows an error beside a field left empty when leaving it', () => {
  renderForm()

  fireEvent.blur(screen.getByLabelText('Title'))

  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Enter a title.')
})

it('shows every missing field on submit and does not call the server', () => {
  renderForm()

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  expect(screen.getByLabelText('Title')).toHaveAccessibleDescription('Enter a title.')
  expect(screen.getByLabelText('Description')).toHaveAccessibleDescription('Describe the item.')
  expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category.')
  expect(screen.getByLabelText('Price in pesos')).toHaveAccessibleDescription('Enter a price above 0.')
  expect(screen.getByLabelText(/^Photo/)).toHaveAccessibleDescription('Choose a photo.')
  expect(createListing).not.toHaveBeenCalled()
})

it('creates a listing once and shows Listing saved', async () => {
  const saved = { ...ownListing, id: 40 }
  createListing.mockResolvedValue(saved)
  const { onSaved } = renderForm()
  fillNewForm()

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  expect(await screen.findByText('Listing saved')).toBeInTheDocument()
  expect(createListing).toHaveBeenCalledOnce()
  expect(createListing).toHaveBeenCalledWith({
    title: 'Used calculator',
    description: 'Works fine',
    condition: 'good',
    price: '12.5',
    categoryId: '5',
    photo,
  })
  expect(onSaved).toHaveBeenCalledWith(saved)
})

it('disables Save while saving', async () => {
  let finish
  createListing.mockReturnValue(new Promise((resolve) => { finish = resolve }))
  renderForm()
  fillNewForm()

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  const button = await screen.findByRole('button', { name: 'Publishing…' })
  expect(button).toBeDisabled()
  fireEvent.click(button)
  expect(createListing).toHaveBeenCalledOnce()

  finish({ ...ownListing, id: 40 })
  expect(await screen.findByText('Listing saved')).toBeInTheDocument()
})

it('puts a 422 error beside its field and keeps what was typed', async () => {
  createListing.mockRejectedValue({
    response: {
      status: 422,
      data: { errors: { price_centavos: ['The price must be positive.'], photo: ['The photo is too big.'] } },
    },
  })
  const { onSaved } = renderForm()
  fillNewForm()

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  await waitFor(() =>
    expect(screen.getByLabelText('Price in pesos')).toHaveAccessibleDescription('The price must be positive.'),
  )
  expect(screen.getByLabelText(/^Photo/)).toHaveAccessibleDescription('The photo is too big.')
  expect(screen.getByLabelText('Title')).toHaveValue('Used calculator')
  expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled()
  expect(onSaved).not.toHaveBeenCalled()
})

it('shows a general message when the server fails', async () => {
  createListing.mockRejectedValue(new Error('Network Error'))
  renderForm()
  fillNewForm()

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again.')
})

it('is prefilled in edit mode with the price in pesos and saves changes', async () => {
  updateListing.mockResolvedValue(ownListing)
  const { onSaved } = renderForm({ listing: ownListing })

  expect(screen.getByLabelText('Title')).toHaveValue(ownListing.title)
  expect(screen.getByLabelText('Price in pesos')).toHaveValue(700)

  fireEvent.change(screen.getByLabelText('Price in pesos'), { target: { value: '650' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByText('Listing saved')).toBeInTheDocument()
  expect(updateListing).toHaveBeenCalledWith(
    ownListing.id,
    expect.objectContaining({ price: '650', categoryId: String(ownListing.category.id), photo: null }),
  )
  expect(onSaved).toHaveBeenCalledWith(ownListing)
})

it('does not show the owner buttons on a new listing', () => {
  renderForm()

  expect(screen.queryByRole('button', { name: 'Mark as sold' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Delete listing' })).not.toBeInTheDocument()
})

it('marks a listing as sold', async () => {
  const sold = { ...ownListing, status: 'sold' }
  markListingSold.mockResolvedValue(sold)
  const { onSaved } = renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }))

  expect(await screen.findByText('Marked as sold')).toBeInTheDocument()
  expect(markListingSold).toHaveBeenCalledWith(ownListing.id)
  expect(onSaved).toHaveBeenCalledWith(sold)
})

it('keeps the listing when the delete confirm is cancelled', () => {
  const { onDeleted } = renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  expect(screen.getByRole('alertdialog', { name: 'Delete this listing?' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Delete listing' })).toHaveFocus()
  expect(deleteListing).not.toHaveBeenCalled()
  expect(onDeleted).not.toHaveBeenCalled()
})

it('closes the delete confirm with the Escape key', () => {
  renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })

  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
})

it('deletes after confirming, then calls onDeleted', async () => {
  deleteListing.mockResolvedValue()
  const { onDeleted } = renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))

  await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
  expect(deleteListing).toHaveBeenCalledWith(ownListing.id)
})

it('shows an error and keeps the confirm open when delete fails', async () => {
  deleteListing.mockRejectedValue(new Error('Network Error'))
  const { onDeleted } = renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again.')
  expect(onDeleted).not.toHaveBeenCalled()
})

it('rejects a photo of the wrong type with a message', () => {
  renderForm()

  fireEvent.change(screen.getByLabelText(/^Photo/), {
    target: { files: [new File(['x'], 'doc.pdf', { type: 'application/pdf' })] },
  })

  expect(screen.getByLabelText(/^Photo/)).toHaveAccessibleDescription('Choose a JPEG or PNG up to 10 MB.')
})

it.each([['0'], ['-5'], ['abc'], ['0.001']])('rejects the price "%s" without sending a request', (price) => {
  renderForm()
  fillNewForm()
  fireEvent.change(screen.getByLabelText('Price in pesos'), { target: { value: price } })

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  expect(screen.getByLabelText('Price in pesos')).toHaveAccessibleDescription('Enter a price above 0.')
  expect(createListing).not.toHaveBeenCalled()
})

it('accepts 12.50 pesos as a valid price', async () => {
  createListing.mockResolvedValue({ ...ownListing, id: 40 })
  renderForm()
  fillNewForm()
  fireEvent.change(screen.getByLabelText('Price in pesos'), { target: { value: '12.50' } })

  fireEvent.click(screen.getByRole('button', { name: 'Publish' }))

  expect(await screen.findByText('Listing saved')).toBeInTheDocument()
  expect(createListing).toHaveBeenCalledWith(expect.objectContaining({ price: '12.50' }))
})

it('moves focus to the message after marking as sold', async () => {
  markListingSold.mockResolvedValue({ ...ownListing, status: 'sold' })
  renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Mark as sold' }))

  expect(await screen.findByText('Marked as sold')).toHaveFocus()
})

it('moves focus to the error message when a delete fails', async () => {
  deleteListing.mockRejectedValue(new Error('Network Error'))
  renderForm({ listing: ownListing })

  fireEvent.click(screen.getByRole('button', { name: 'Delete listing' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yes, delete it' }))

  expect(await screen.findByRole('alert')).toHaveFocus()
})
