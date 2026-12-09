import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import HowItWorks from './HowItWorks'

it('shows the three steps and the shelf drawing with its link to selling', () => {
  render(
    <MemoryRouter>
      <HowItWorks />
    </MemoryRouter>,
  )

  expect(screen.getByRole('heading', { name: 'One photo. Several listings.' })).toBeInTheDocument()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByRole('img', { name: /Drawing of a shelf/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Try it' })).toHaveAttribute('href', '/sell')
})
