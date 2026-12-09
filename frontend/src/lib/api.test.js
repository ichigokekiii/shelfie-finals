import { AxiosError } from 'axios'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import api, { setUnauthorizedHandler } from './api'

const originalAdapter = api.defaults.adapter

// A fake adapter answers every request with the given status, so no network is used.
function answerWith(status) {
  api.defaults.adapter = (config) => {
    const response = { status, data: {}, headers: {}, config }
    if (status < 400) return Promise.resolve(response)
    return Promise.reject(new AxiosError('failed', 'ERR_BAD_REQUEST', config, null, response))
  }
}

let handler

beforeEach(() => {
  handler = vi.fn()
  setUnauthorizedHandler(handler)
})

afterEach(() => {
  api.defaults.adapter = originalAdapter
  setUnauthorizedHandler(null)
})

it('calls the handler once when a normal request gets 401', async () => {
  answerWith(401)

  await expect(api.get('/me/saves')).rejects.toMatchObject({ response: { status: 401 } })

  expect(handler).toHaveBeenCalledTimes(1)
})

it.each(['/user', '/login', '/register', '/logout'])('ignores a 401 from %s', async (path) => {
  answerWith(401)

  await expect(api.get(path)).rejects.toBeDefined()

  expect(handler).not.toHaveBeenCalled()
})

it.each([403, 422, 500])('passes a %i through without calling the handler', async (status) => {
  answerWith(status)

  await expect(api.get('/me/saves')).rejects.toMatchObject({ response: { status } })

  expect(handler).not.toHaveBeenCalled()
})

it('does not fail on 401 when no handler is registered', async () => {
  setUnauthorizedHandler(null)
  answerWith(401)

  await expect(api.get('/me/saves')).rejects.toMatchObject({ response: { status: 401 } })
})

it('returns successful responses untouched', async () => {
  answerWith(200)

  const response = await api.get('/me/saves')

  expect(response.status).toBe(200)
  expect(handler).not.toHaveBeenCalled()
})
