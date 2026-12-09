import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { updateProfile } from '../api/profile'
import AuthContext from '../auth/AuthContext'
import EditProfilePage from './EditProfilePage'

vi.mock('../api/profile', () => ({ updateProfile: vi.fn() }))

const user = { id: 4, name: 'Dee', email: 'dee@example.com', location: null, avatar_url: null }
const updateUser = vi.fn()

function renderPage() {
  render(
    <AuthContext.Provider value={{ user, isLoading: false, updateUser }}>
      <MemoryRouter initialEntries={['/me/edit']}>
        <Routes>
          <Route path="/me/edit" element={<EditProfilePage />} />
          <Route path="/me/about" element={<p>About page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})

it('fills in the form with the current details', () => {
  renderPage()

  expect(screen.getByRole('heading', { level: 1, name: 'Edit profile' })).toBeInTheDocument()
  expect(screen.getByLabelText('Name')).toHaveValue('Dee')
  expect(screen.getByLabelText('Location (optional)')).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
})

it('saves, updates the signed-in user and goes to the about tab', async () => {
  updateProfile.mockResolvedValue({ ...user, name: 'Dee Cruz' })
  renderPage()

  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Dee Cruz' } })
  fireEvent.change(screen.getByLabelText('Location (optional)'), { target: { value: 'Cebu' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  await waitFor(() =>
    expect(updateProfile).toHaveBeenCalledWith({ name: 'Dee Cruz', location: 'Cebu', avatar: null }),
  )
  expect(updateUser).toHaveBeenCalledWith({ ...user, name: 'Dee Cruz' })
  expect(await screen.findByText('About page')).toBeInTheDocument()
})

it('shows the server errors next to each field', async () => {
  updateProfile.mockRejectedValue({
    response: { status: 422, data: { errors: { name: ['The name field is required.'], avatar: ['Bad image.'] } } },
  })
  renderPage()

  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByText('The name field is required.')).toBeInTheDocument()
  expect(screen.getByText('Bad image.')).toBeInTheDocument()
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('The name field is required.')
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled()
})

it('previews a chosen photo', () => {
  renderPage()
  const file = new File(['x'], 'me.png', { type: 'image/png' })

  fireEvent.change(screen.getByLabelText(/Profile photo/), { target: { files: [file] } })

  expect(screen.getByAltText('Preview of your new profile photo')).toHaveAttribute('src', 'blob:preview')
})

it('rejects a photo over 10 MB without sending it', async () => {
  renderPage()
  const big = new File(['x'], 'big.png', { type: 'image/png' })
  Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 })

  fireEvent.change(screen.getByLabelText(/Profile photo/), { target: { files: [big] } })

  expect(screen.getByText('Choose a JPEG or PNG up to 10 MB.')).toBeInTheDocument()
  expect(screen.queryByAltText('Preview of your new profile photo')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ avatar: null })))
})
