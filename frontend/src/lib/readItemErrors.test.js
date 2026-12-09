import { expect, it } from 'vitest'
import readItemErrors from './readItemErrors'

it('groups Laravel messages by item index and field', () => {
  const error = {
    response: {
      status: 422,
      data: {
        errors: {
          'items.1.price_centavos': ['Enter a price.', 'Too low.'],
          'items.1.title': ['Enter a title.'],
          'items.0.category_id': ['Pick a category.'],
          items: ['Pick at least one item.'],
        },
      },
    },
  }

  expect(readItemErrors(error)).toEqual({
    0: { category_id: 'Pick a category.' },
    1: { price_centavos: 'Enter a price.', title: 'Enter a title.' },
  })
})

it('returns nothing for an error that is not a 422', () => {
  expect(readItemErrors({ response: { status: 502 } })).toEqual({})
  expect(readItemErrors(new Error('Network Error'))).toEqual({})
})
