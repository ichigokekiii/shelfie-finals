import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { saveListing, unsaveListing } from '../../api/saves'
import AuthContext from '../../auth/AuthContext'
import SaveButton from './SaveButton'

vi.mock('../../api/saves', () => ({ saveListing: vi.fn(), unsaveListing: vi.fn() }))

function renderButton(user = { id: 4, name: 'Dee' }, initialSaved = false) {
  return render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter initialEntries={['/listings/5']}>
        <Routes>
          <Route path="/listings/5" element={<SaveButton listingId={5} title="Lamp" initialSaved={initialSaved} />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  saveListing.mockResolvedValue()
  unsaveListing.mockResolvedValue()
})

it('marks the bookmark at once and saves on the server', async () => {
  renderButton()
  const button = screen.getByRole('button', { name: 'Save Lamp' })
  expect(button).toHaveAttribute('aria-pressed', 'false')

  fireEvent.click(button)

  expect(screen.getByRole('button', { name: 'Remove Lamp from saved' })).toHaveAttribute('aria-pressed', 'true')
  await waitFor(() => expect(saveListing).toHaveBeenCalledWith(5))
})

it('unsaves a saved listing', async () => {
  renderButton({ id: 4 }, true)

  fireEvent.click(screen.getByRole('button', { name: 'Remove Lamp from saved' }))

  await waitFor(() => expect(unsaveListing).toHaveBeenCalledWith(5))
  expect(screen.getByRole('button', { name: 'Save Lamp' })).toBeInTheDocument()
})

it('rolls the bookmark back when the call fails', async () => {
  saveListing.mockRejectedValue(new Error('down'))
  renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Save Lamp' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i)
  expect(screen.getByRole('button', { name: 'Save Lamp' })).toHaveAttribute('aria-pressed', 'false')
})

it('ends in one consistent state after two quick clicks', async () => {
  let finishFirst
  saveListing.mockReturnValueOnce(new Promise((resolve) => { finishFirst = resolve }))
  renderButton()

  fireEvent.click(screen.getByRole('button', { name: 'Save Lamp' }))
  fireEvent.click(screen.getByRole('button', { name: 'Remove Lamp from saved' }))
  // The second click waits for the first request instead of racing it.
  expect(unsaveListing).not.toHaveBeenCalled()
  finishFirst()

  await waitFor(() => expect(unsaveListing).toHaveBeenCalledTimes(1))
  expect(saveListing).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Save Lamp' })).toHaveAttribute('aria-pressed', 'false')
})

it('sends a guest to the login page', async () => {
  renderButton(null)

  fireEvent.click(screen.getByRole('button', { name: 'Save Lamp' }))

  expect(screen.getByText('Login page')).toBeInTheDocument()
  expect(saveListing).not.toHaveBeenCalled()
})
