import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import Button from './Button'

it('is type="button" by default and calls onClick', () => {
  const handleClick = vi.fn()
  render(<Button onClick={handleClick}>Save</Button>)

  const button = screen.getByRole('button', { name: 'Save' })
  expect(button).toHaveAttribute('type', 'button')
  fireEvent.click(button)
  expect(handleClick).toHaveBeenCalledTimes(1)
})
