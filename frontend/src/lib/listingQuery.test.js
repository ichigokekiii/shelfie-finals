import { expect, it } from 'vitest'
import { readFeedParams, toApiQuery, toSearchString } from './listingQuery'

const read = (text) => readFeedParams(new URLSearchParams(text))

it('reads a clean set of filters and defaults the sort', () => {
  expect(read('')).toEqual({ q: '', category: '', condition: '', min_price: '', max_price: '', sort: 'newest' })
  expect(read('q=  mug &category=home&condition=good&min_price=100&max_price=500&sort=cheapest')).toEqual({
    q: 'mug',
    category: 'home',
    condition: 'good',
    min_price: '100',
    max_price: '500',
    sort: 'cheapest',
  })
})

it('drops values that are not valid instead of crashing', () => {
  const params = read('min_price=abc&max_price=-5&condition=broken&sort=random&category=all')
  expect(params).toEqual({ q: '', category: '', condition: '', min_price: '', max_price: '', sort: 'newest' })
})

it('swaps a backwards price range', () => {
  const params = read('min_price=900&max_price=100')
  expect(params.min_price).toBe('100')
  expect(params.max_price).toBe('900')
})

it('turns pesos into centavos for the API and leaves out empty filters', () => {
  const params = read('q=lamp&min_price=10.5&max_price=200')
  expect(toApiQuery(params, 1)).toEqual({ q: 'lamp', min_price: 1050, max_price: 20000, sort: 'newest', page: 1 })
  expect(toApiQuery(read('category=books&sort=priciest'), 3)).toEqual({ category: 'books', sort: 'priciest', page: 3 })
})

it('builds a short search string that skips defaults', () => {
  expect(toSearchString(read(''))).toBe('')
  expect(toSearchString(read('sort=newest&category=home&q=big mug'))).toBe('q=big+mug&category=home')
  expect(toSearchString(read('sort=cheapest'))).toBe('sort=cheapest')
})

it('ignores condition names that only exist on every object', () => {
  expect(read('condition=toString').condition).toBe('')
  expect(read('condition=__proto__').condition).toBe('')
})

it('accepts only plain peso amounts with up to two decimals', () => {
  for (const bad of ['0x10', '1e21', '1e3', '-1', ' ', '.5', '5.', '1.234', 'Infinity']) {
    expect(read(`min_price=${bad}`).min_price).toBe('')
  }
  expect(read('min_price=0&max_price=12.5').max_price).toBe('12.5')
  expect(read('min_price=0').min_price).toBe('0')
})
