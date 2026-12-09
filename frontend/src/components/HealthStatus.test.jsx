import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../lib/api'
import HealthStatus from './HealthStatus'

vi.mock('../lib/api', () => ({ default: { get: vi.fn() } }))

// An axios error carries the server's reply in error.response.
function httpError(status, data) {
  return { response: { status, data } }
}

describe('HealthStatus', () => {
  // Braces matter: Vitest runs a function returned by beforeEach as cleanup.
  beforeEach(() => {
    api.get.mockReset()
  })

  it('shows a loading message while the request is waiting', () => {
    api.get.mockReturnValue(new Promise(() => {}))
    render(<HealthStatus />)

    expect(screen.getByRole('status')).toHaveTextContent('Checking database…')
    expect(api.get).toHaveBeenCalledWith('/health', expect.objectContaining({ timeout: 10000 }))
  })

  it('shows that the database is connected', async () => {
    api.get.mockResolvedValue({ data: { status: 'ok', database: true } })
    render(<HealthStatus />)

    expect(await screen.findByText('Database connected')).toBeInTheDocument()
  })

  it('shows that the database is not reachable on the 503 reply', async () => {
    api.get.mockRejectedValue(httpError(503, { database: false }))
    render(<HealthStatus />)

    expect(await screen.findByText('The database is not reachable.')).toBeInTheDocument()
  })

  it.each([
    ['the network fails', () => api.get.mockRejectedValue(new Error('Network Error'))],
    ['the proxy answers 500', () => api.get.mockRejectedValue(httpError(500, ''))],
    ['a 503 is not from the health route', () => api.get.mockRejectedValue(httpError(503, 'Maintenance'))],
    ['a 200 reply is not a health reply', () => api.get.mockResolvedValue({ data: '<html></html>' })],
  ])('says the backend cannot be reached when %s', async (_, arrange) => {
    arrange()
    render(<HealthStatus />)

    expect(await screen.findByText('Cannot reach the backend.')).toBeInTheDocument()
  })

  it('cancels the request when it leaves the screen', () => {
    api.get.mockReturnValue(new Promise(() => {}))
    const { unmount } = render(<HealthStatus />)
    const { signal } = api.get.mock.calls[0][1]

    unmount()

    expect(signal.aborted).toBe(true)
  })
})
