import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import EditProfilePage from './EditProfilePage'

const user = { id: 4, name: 'Dee', email: 'dee@example.com', location: null }

it('fills in the form and keeps saving switched off', () => {
  render(
    <AuthContext.Provider value={{ user, isLoading: false }}>
      <MemoryRouter>
        <EditProfilePage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )

  expect(screen.getByRole('heading', { level: 1, name: 'Edit profile' })).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Dee Cruz' } })
  expect(screen.getByLabelText('Name')).toHaveValue('Dee Cruz')
  expect(screen.getByLabelText('Location (optional)')).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled()
})
