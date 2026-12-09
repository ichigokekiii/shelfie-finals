import { expect, it } from 'vitest'
import readServerErrors from './readServerErrors'

it('uses the first Laravel validation message for each field', () => {
  const error = {
    response: {
      status: 422,
      data: {
        errors: {
          email: ['Enter a valid email.', 'Email is required.'],
          password: ['The password is too short.'],
        },
      },
    },
  }

  expect(readServerErrors(error)).toEqual({
    fieldErrors: {
      email: 'Enter a valid email.',
      password: 'The password is too short.',
    },
    formError: '',
  })
})

it('shows a wait message for rate limits', () => {
  expect(readServerErrors({ response: { status: 429 } })).toEqual({
    fieldErrors: {},
    formError: 'Too many attempts. Please wait a minute and try again.',
  })
})

it('shows a retry message when the server cannot be reached', () => {
  expect(readServerErrors(new Error('Network Error'))).toEqual({
    fieldErrors: {},
    formError: 'Something went wrong. Please try again.',
  })
})
