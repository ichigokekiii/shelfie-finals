import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, expect, it, vi } from 'vitest'
import DrawLayer from './DrawLayer'

// jsdom has no PointerEvent, so this stand-in keeps the mouse position on the event.
beforeAll(() => {
  window.PointerEvent = class PointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init)
      this.isPrimary = init.isPrimary ?? true
      this.pointerId = init.pointerId ?? 1
    }
  }
})

// The layer is 200 px by 100 px at the top left corner of the page.
function renderLayer(props = {}) {
  const onAddBox = vi.fn()
  render(<DrawLayer onAddBox={onAddBox} disabled={false} {...props} />)
  const layer = screen.getByLabelText(/drawing area/i)
  layer.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 })
  return { layer, onAddBox }
}

function drag(layer, from, to) {
  fireEvent.pointerDown(layer, { clientX: from[0], clientY: from[1], pointerId: 1 })
  fireEvent.pointerMove(layer, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(layer, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

it('adds a box in fractions when the pointer is dragged', () => {
  const { layer, onAddBox } = renderLayer()
  drag(layer, [20, 10], [120, 60])
  expect(onAddBox).toHaveBeenCalledWith({ x: 0.1, y: 0.1, width: 0.5, height: 0.5 })
})

it('adds a box when dragging up and to the left', () => {
  const { layer, onAddBox } = renderLayer()
  drag(layer, [120, 60], [20, 10])
  expect(onAddBox).toHaveBeenCalledWith({ x: 0.1, y: 0.1, width: 0.5, height: 0.5 })
})

it('adds nothing for a tiny drag', () => {
  const { layer, onAddBox } = renderLayer()
  drag(layer, [20, 10], [21, 11])
  expect(onAddBox).not.toHaveBeenCalled()
})

it('renders nothing when disabled', () => {
  render(<DrawLayer onAddBox={vi.fn()} disabled />)
  expect(screen.queryByLabelText(/drawing area/i)).not.toBeInTheDocument()
})

it('adds a centred box with the keyboard, moves it, resizes it and confirms it', () => {
  const { layer, onAddBox } = renderLayer()
  layer.focus()
  fireEvent.keyDown(layer, { key: 'Enter' })
  expect(screen.getByRole('status')).toHaveTextContent('30% from the left, 30% from the top, 40% wide and 40% tall')
  const box = screen.getByTestId('keyboard-box')
  expect(box).toHaveStyle({ left: '30%', top: '30%', width: '40%', height: '40%' })

  fireEvent.keyDown(layer, { key: 'ArrowRight' })
  expect(box).toHaveStyle({ left: '32%' })
  expect(screen.getByRole('status')).toHaveTextContent('32% from the left')
  fireEvent.keyDown(layer, { key: 'ArrowDown', shiftKey: true })
  expect(box).toHaveStyle({ height: '42%' })

  fireEvent.keyDown(layer, { key: 'Enter' })
  expect(onAddBox).toHaveBeenCalledTimes(1)
  const added = onAddBox.mock.calls[0][0]
  expect(onAddBox.mock.calls[0][1]).toEqual({ byKeyboard: true })
  expect(added.x).toBeCloseTo(0.32)
  expect(added.height).toBeCloseTo(0.42)
  expect(screen.queryByTestId('keyboard-box')).not.toBeInTheDocument()
})

it('removes the keyboard box with Delete without adding it', () => {
  const { layer, onAddBox } = renderLayer()
  fireEvent.keyDown(layer, { key: 'Enter' })
  fireEvent.keyDown(layer, { key: 'Delete' })
  expect(screen.queryByTestId('keyboard-box')).not.toBeInTheDocument()
  expect(onAddBox).not.toHaveBeenCalled()
})

it('shows a help line for the keyboard', () => {
  renderLayer()
  expect(screen.getByText(/press Enter/i)).toBeVisible()
})

it('ignores a drag that does not start with the primary pointer or left button', () => {
  const { layer, onAddBox } = renderLayer()
  fireEvent.pointerDown(layer, { clientX: 20, clientY: 10, isPrimary: false })
  fireEvent.pointerMove(layer, { clientX: 120, clientY: 60 })
  fireEvent.pointerUp(layer, { clientX: 120, clientY: 60 })
  fireEvent.pointerDown(layer, { clientX: 20, clientY: 10, button: 2 })
  fireEvent.pointerUp(layer, { clientX: 120, clientY: 60 })
  expect(onAddBox).not.toHaveBeenCalled()
  expect(screen.queryByTestId('drag-box')).not.toBeInTheDocument()
})

it('holds a drag that starts and ends outside the layer at the photo edges', () => {
  const { layer, onAddBox } = renderLayer()
  drag(layer, [-50, -20], [300, 150])
  expect(onAddBox).toHaveBeenCalledWith({ x: 0, y: 0, width: 1, height: 1 })
})

it('cancels a drag with Escape', () => {
  const { layer, onAddBox } = renderLayer()
  fireEvent.pointerDown(layer, { clientX: 20, clientY: 10 })
  fireEvent.pointerMove(layer, { clientX: 120, clientY: 60 })
  expect(screen.getByTestId('drag-box')).toBeInTheDocument()
  fireEvent.keyDown(layer, { key: 'Escape' })
  expect(screen.queryByTestId('drag-box')).not.toBeInTheDocument()
  fireEvent.pointerUp(layer, { clientX: 120, clientY: 60 })
  expect(onAddBox).not.toHaveBeenCalled()
})

it('clears a drag in progress when disabled', () => {
  const onAddBox = vi.fn()
  const { rerender } = render(<DrawLayer onAddBox={onAddBox} disabled={false} />)
  const layer = screen.getByLabelText(/drawing area/i)
  layer.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 })
  fireEvent.pointerDown(layer, { clientX: 20, clientY: 10 })
  fireEvent.pointerMove(layer, { clientX: 120, clientY: 60 })

  rerender(<DrawLayer onAddBox={onAddBox} disabled />)
  rerender(<DrawLayer onAddBox={onAddBox} disabled={false} />)

  expect(screen.queryByTestId('drag-box')).not.toBeInTheDocument()
  expect(onAddBox).not.toHaveBeenCalled()
})
