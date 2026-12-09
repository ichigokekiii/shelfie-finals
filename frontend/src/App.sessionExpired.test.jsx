import { StrictMode } from 'react'
import { act, render, screen } from '@testing-library/react'
import { AxiosError } from 'axios'
import { BrowserRouter } from 'react-router'
import { afterEach, expect, it } from 'vitest'
import App from './App'
import AuthProvider from './auth/AuthProvider'
import api from './lib/api'

const originalAdapter = api.defaults.adapter

afterEach(() => {
  api.defaults.adapter = originalAdapter
  window.history.replaceState(null, '', '/')
})

it('shows the session expired message when a 401 happens on a protected page', async () => {
  const member = { id: 1, name: 'Ana', email: 'ana@example.test', role: 'member' }
  // A fake server: the member is signed in, then every other call says the session is gone.
  api.defaults.adapter = (config) => {
    if (config.url === '/user') {
      return Promise.resolve({ status: 200, data: { data: member }, headers: {}, config })
    }
    const response = { status: 401, data: {}, headers: {}, config }
    return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response))
  }
  window.history.replaceState(null, '', '/me/edit')

  render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>,
  )
  await screen.findByRole('button', { name: /save/i })

  await act(() => api.post('/conversations/1/messages').catch(() => {}))

  expect(await screen.findByText('Your session expired. Please sign in again.')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/login')
})
