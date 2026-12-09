import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, expect, it, vi } from 'vitest'
import DrawLayer from './DrawLayer'

// jsdom has no PointerEvent, so this stand-in keeps the mouse position on the event.
beforeAll(() => {
  window.PointerEvent = class PointerEvent extends MouseEvent {}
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
  const box = screen.getByTestId('keyboard-box')
  expect(box).toHaveStyle({ left: '30%', top: '30%', width: '40%', height: '40%' })

  fireEvent.keyDown(layer, { key: 'ArrowRight' })
  expect(box).toHaveStyle({ left: '32%' })
  fireEvent.keyDown(layer, { key: 'ArrowDown', shiftKey: true })
  expect(box).toHaveStyle({ height: '42%' })

  fireEvent.keyDown(layer, { key: 'Enter' })
  expect(onAddBox).toHaveBeenCalledTimes(1)
  const added = onAddBox.mock.calls[0][0]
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
