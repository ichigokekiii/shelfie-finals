import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeAll, expect, it, vi } from 'vitest'
import { sampleUpload } from '../../sample/upload'
import SelectItems from './SelectItems'

beforeAll(() => {
  window.PointerEvent = class PointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init)
      this.isPrimary = init.isPrimary ?? true
      this.pointerId = init.pointerId ?? 1
    }
  }
})

function renderSelector(onNext = vi.fn()) {
  render(
    <MemoryRouter>
      <SelectItems upload={sampleUpload} initialSelectedIds={[20, 21]} onNext={onNext} />
    </MemoryRouter>,
  )
  return onNext
}

function drawBox() {
  fireEvent.click(screen.getByRole('button', { name: 'Add a box by hand' }))
  const layer = screen.getByLabelText(/drawing area/i)
  layer.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 })
  fireEvent.pointerDown(layer, { clientX: 20, clientY: 10, pointerId: 1 })
  fireEvent.pointerMove(layer, { clientX: 120, clientY: 60, pointerId: 1 })
  fireEvent.pointerUp(layer, { clientX: 120, clientY: 60, pointerId: 1 })
}

it('adds a checked "Drawn by hand" item and updates the count', () => {
  renderSelector()
  expect(screen.getByText('2 of 4 selected')).toBeInTheDocument()

  drawBox()

  expect(screen.getByText('3 of 5 selected')).toBeInTheDocument()
  expect(screen.getByRole('checkbox', { name: /drawn by hand/i })).toBeChecked()
  expect(screen.getByRole('button', { name: /Item 5: drawn by hand/i })).toHaveAttribute('aria-pressed', 'true')
  // Drawing turns off after one box.
  expect(screen.queryByLabelText(/drawing area/i)).not.toBeInTheDocument()
})

it('unchecking a drawn item removes its highlight and lowers the count', () => {
  renderSelector()
  drawBox()
  fireEvent.click(screen.getByRole('checkbox', { name: /drawn by hand/i }))
  expect(screen.getByRole('button', { name: /Item 5: drawn by hand/i })).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByText('2 of 5 selected')).toBeInTheDocument()
})

it('removes a drawn item with its Remove button', () => {
  renderSelector()
  drawBox()
  fireEvent.click(screen.getByRole('button', { name: 'Remove box 5' }))
  expect(screen.queryByRole('checkbox', { name: /drawn by hand/i })).not.toBeInTheDocument()
  expect(screen.getByText('2 of 4 selected')).toBeInTheDocument()
})

it('passes the drawn boxes to onNext', () => {
  const onNext = renderSelector()
  drawBox()
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  const [ids, drawn] = onNext.mock.calls[0]
  expect(ids).toHaveLength(3)
  expect(drawn).toHaveLength(1)
  expect(drawn[0]).toMatchObject({ label: 'Drawn by hand', source: 'manual' })
})

it('can turn drawing off again', () => {
  renderSelector()
  fireEvent.click(screen.getByRole('button', { name: 'Add a box by hand' }))
  fireEvent.click(screen.getByRole('button', { name: 'Stop drawing' }))
  expect(screen.queryByLabelText(/drawing area/i)).not.toBeInTheDocument()
})

it('moves focus to the new checkbox after a keyboard box is kept', () => {
  renderSelector()
  fireEvent.click(screen.getByRole('button', { name: 'Add a box by hand' }))
  const layer = screen.getByLabelText(/drawing area/i)
  fireEvent.keyDown(layer, { key: 'Enter' })
  fireEvent.keyDown(layer, { key: 'Enter' })
  expect(screen.getByRole('checkbox', { name: /drawn by hand/i })).toHaveFocus()
})
