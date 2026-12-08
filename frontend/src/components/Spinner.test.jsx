import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import Spinner from './Spinner'

it('announces its label as a status', () => {
  render(<Spinner />)

  expect(screen.getByRole('status')).toHaveTextContent('Loading')
})
