import { expect, it } from 'vitest'
import readItemErrors, { readFirstMessage } from './readItemErrors'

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

it('keeps nested box errors, candidate_id errors and whole-item errors', () => {
  const error = {
    response: {
      status: 422,
      data: {
        errors: {
          'items.0.box.x': ['The box is outside the photo.'],
          'items.0.candidate_id': ['That candidate is not yours.'],
          'items.2': ['This item is not valid.'],
        },
      },
    },
  }

  expect(readItemErrors(error)).toEqual({
    0: { 'box.x': 'The box is outside the photo.', candidate_id: 'That candidate is not yours.' },
    2: { item: 'This item is not valid.' },
  })
})

it('reads the first message of any error, including the "items" key', () => {
  const error = { response: { status: 422, data: { errors: { items: ['Pick at least one item.'] } } } }

  expect(readItemErrors(error)).toEqual({})
  expect(readFirstMessage(error)).toBe('Pick at least one item.')
  expect(readFirstMessage({ response: { status: 502 } })).toBe('')
})
