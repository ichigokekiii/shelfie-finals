import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import TextField from './TextField'

it('links its error to the input with aria-describedby', () => {
  render(<TextField label="Email" name="email" type="email" value="" onChange={vi.fn()} error="Enter your email." />)

  const input = screen.getByLabelText('Email')
  expect(input).toHaveAttribute('aria-describedby', 'email-error')
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(input).toHaveAccessibleDescription('Enter your email.')
})
