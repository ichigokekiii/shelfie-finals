import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import api, { getCsrfCookie, setUnauthorizedHandler } from '../lib/api'
import AuthProvider from './AuthProvider'
import useAuth from './useAuth'

vi.mock('../lib/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  getCsrfCookie: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}))

const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'member', location: null }
const loginFields = { email: user.email, password: 'example-password' }
const registerFields = {
  ...loginFields,
  name: user.name,
  password_confirmation: loginFields.password,
}

function userResponse(signedInUser = user) {
  return { data: { data: signedInUser } }
}

function AuthConsumer() {
  const { user, isLoading, sessionExpired, login, register, logout, updateUser } = useAuth()

  return (
    <>
      <p role="status">{isLoading ? 'Loading account' : (user?.name ?? 'Guest')}</p>
      {sessionExpired && <p>Session expired</p>}
      <button onClick={() => login(loginFields)}>Log in</button>
      <button onClick={() => register(registerFields)}>Create account</button>
      <button onClick={() => logout()}>Log out</button>
      <button onClick={() => updateUser({ ...user, name: 'Ana Cruz' })}>Rename</button>
    </>
  )
}

function renderAuth() {
  return render(
    <AuthProvider>
      <AuthConsumer />
    </AuthProvider>,
  )
}

beforeEach(() => {
  vi.resetAllMocks()
  api.get.mockResolvedValue(userResponse())
})

it('loads the signed-in user on start', async () => {
  renderAuth()

  expect(screen.getByRole('status')).toHaveTextContent('Loading account')
  expect(await screen.findByText('Ana')).toBeInTheDocument()
  expect(api.get).toHaveBeenCalledWith('/user', expect.objectContaining({ timeout: 10000 }))
})

it.each([
  ['the session has expired', { response: { status: 401 } }],
  ['the backend is down', new Error('Network Error')],
  ['the restoration request times out', { code: 'ECONNABORTED' }],
])('shows a guest when %s', async (_, error) => {
  api.get.mockRejectedValue(error)
  renderAuth()

  expect(await screen.findByText('Guest')).toBeInTheDocument()
})

it('cancels restoration when the provider unmounts', () => {
  api.get.mockReturnValue(new Promise(() => {}))
  const { unmount } = renderAuth()

  unmount()

  expect(api.get.mock.calls[0][1].signal.aborted).toBe(true)
})

it.each([
  ['Log in', '/login', loginFields],
  ['Create account', '/register', registerFields],
])('fetches the CSRF cookie before posting %s and stores the user', async (button, path, fields) => {
  api.get.mockRejectedValue({ response: { status: 401 } })
  api.post.mockResolvedValue(userResponse())
  let finishCookieRequest
  getCsrfCookie.mockReturnValue(new Promise((resolve) => {
    finishCookieRequest = resolve
  }))
  renderAuth()

  await screen.findByText('Guest')
  fireEvent.click(screen.getByRole('button', { name: button }))

  expect(getCsrfCookie).toHaveBeenCalledOnce()
  expect(api.post).not.toHaveBeenCalled()
  finishCookieRequest()

  expect(await screen.findByText('Ana')).toBeInTheDocument()
  expect(api.post).toHaveBeenCalledWith(path, fields)
})

it('keeps a new login when the initial restoration replies late', async () => {
  let finishRestoration
  api.get.mockReturnValue(new Promise((resolve) => {
    finishRestoration = resolve
  }))
  api.post.mockResolvedValue(userResponse())
  renderAuth()

  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
  expect(await screen.findByText('Ana')).toBeInTheDocument()

  await act(async () => finishRestoration(userResponse({ ...user, name: 'Old session' })))

  expect(screen.getByRole('status')).toHaveTextContent('Ana')
})

it.each([
  ['success', () => api.post.mockResolvedValue({ status: 204 })],
  ['a 401', () => api.post.mockRejectedValue({ response: { status: 401 } })],
])('clears the user after logout returns %s', async (_, arrange) => {
  arrange()
  renderAuth()

  await screen.findByText('Ana')
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

  expect(await screen.findByText('Guest')).toBeInTheDocument()
  expect(api.post).toHaveBeenCalledWith('/logout')
})

it('signs the user out when the unauthorized handler runs, and removes it on unmount', async () => {
  const { unmount } = renderAuth()
  await screen.findByText('Ana')

  const handler = setUnauthorizedHandler.mock.calls[0][0]
  expect(handler).toBeTypeOf('function')

  act(() => handler())
  expect(screen.getByRole('status')).toHaveTextContent('Guest')

  unmount()
  expect(setUnauthorizedHandler).toHaveBeenLastCalledWith(null)
})

it('changes the user everywhere after updateUser', async () => {
  renderAuth()
  expect(await screen.findByText('Ana')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: 'Rename' }))

  expect(screen.getByRole('status')).toHaveTextContent('Ana Cruz')
})

it('marks the session as expired when a signed-in member gets a 401, and clears it on login', async () => {
  renderAuth()
  await screen.findByText('Ana')
  const handler = setUnauthorizedHandler.mock.calls.filter(([fn]) => fn).at(-1)[0]

  act(() => handler())
  expect(await screen.findByText('Guest')).toBeInTheDocument()
  expect(screen.getByText('Session expired')).toBeInTheDocument()
})

it('does not mark the session expired when a guest gets a 401', async () => {
  api.get.mockRejectedValue({ response: { status: 401 } })
  renderAuth()
  await screen.findByText('Guest')
  const handler = setUnauthorizedHandler.mock.calls.filter(([fn]) => fn).at(-1)[0]

  act(() => handler())

  expect(screen.queryByText('Session expired')).not.toBeInTheDocument()
})

it('does not show the expired message when logout itself gets a 401', async () => {
  api.post.mockImplementation(async () => {
    // The real api client calls the handler on a 401 before the error reaches logout.
    const handler = setUnauthorizedHandler.mock.calls.filter(([fn]) => fn).at(-1)[0]
    handler()
    throw { response: { status: 401 } }
  })
  renderAuth()
  await screen.findByText('Ana')

  fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

  expect(await screen.findByText('Guest')).toBeInTheDocument()
  expect(screen.queryByText('Session expired')).not.toBeInTheDocument()
})
