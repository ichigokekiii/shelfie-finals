import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it } from 'vitest'
import AuthContext from '../auth/AuthContext'
import ThreadPage from './ThreadPage'

function renderAt(path) {
  render(
    <AuthContext.Provider value={{ user: { id: 4, name: 'Dee' }, isLoading: false }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/messages/:id" element={<ThreadPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

it('shows the chat with a way back and sending switched off', () => {
  renderAt('/messages/7')

  expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Back to messages' })).toHaveAttribute('href', '/messages')
  expect(screen.getByText('Hi, is the jacket still there?')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
})

it('shows the not-found page for a chat that does not exist', () => {
  renderAt('/messages/999')

  expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
})
