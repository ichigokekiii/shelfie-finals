import { expect, it } from 'vitest'
import filterSample from './filterSample'

const make = (id, extra = {}) => ({
  id,
  title: `Item ${id}`,
  status: 'available',
  condition: 'good',
  price_centavos: id * 1000,
  created_at: `2026-12-${String(id).padStart(2, '0')}T00:00:00Z`,
  category: { slug: 'home' },
  ...extra,
})

it('hides sold and hidden listings and sorts newest first', () => {
  const listings = [make(1), make(2, { status: 'sold' }), make(3, { status: 'hidden' }), make(4)]
  const result = filterSample(listings, { sort: 'newest', page: 1 })
  expect(result.data.map((item) => item.id)).toEqual([4, 1])
})

it('filters by search word, category, condition and price in centavos', () => {
  const listings = [
    make(1, { title: 'Blue mug' }),
    make(2, { title: 'Red mug', condition: 'fair' }),
    make(3, { title: 'Blue lamp', category: { slug: 'decor' } }),
  ]
  expect(filterSample(listings, { q: 'MUG', sort: 'newest', page: 1 }).data).toHaveLength(2)
  expect(filterSample(listings, { category: 'decor', sort: 'newest', page: 1 }).data[0].id).toBe(3)
  expect(filterSample(listings, { condition: 'fair', sort: 'newest', page: 1 }).data[0].id).toBe(2)
  expect(filterSample(listings, { min_price: 1500, max_price: 2500, sort: 'newest', page: 1 }).data[0].id).toBe(2)
})

it('sorts by price', () => {
  const listings = [make(2), make(1), make(3)]
  expect(filterSample(listings, { sort: 'cheapest', page: 1 }).data.map((item) => item.id)).toEqual([1, 2, 3])
  expect(filterSample(listings, { sort: 'priciest', page: 1 }).data.map((item) => item.id)).toEqual([3, 2, 1])
})

it('pages the results and reports the last page', () => {
  const listings = [make(1), make(2), make(3), make(4), make(5)]
  const first = filterSample(listings, { sort: 'cheapest', page: 1 }, 2)
  const last = filterSample(listings, { sort: 'cheapest', page: 3 }, 2)
  expect(first.data.map((item) => item.id)).toEqual([1, 2])
  expect(first.meta).toEqual({ current_page: 1, last_page: 3 })
  expect(last.data.map((item) => item.id)).toEqual([5])
  expect(filterSample([], { sort: 'newest', page: 1 }).meta.last_page).toBe(1)
})
