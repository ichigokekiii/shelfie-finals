import { describe, expect, it } from 'vitest'
import formatPeso from './formatPeso'

describe('formatPeso', () => {
  it.each([
    [185000, '₱1,850'],
    [0, '₱0'],
    [125000000, '₱1,250,000'],
    [185050, '₱1,850.50'],
  ])('formats %i centavos as %s', (centavos, expected) => {
    expect(formatPeso(centavos)).toBe(expected)
  })
})
