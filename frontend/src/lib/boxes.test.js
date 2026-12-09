import { describe, expect, it } from 'vitest'
import { boxFromDrag, clampBox, moveBox, pointToFraction, resizeBox } from './boxes'

describe('clampBox', () => {
  it('leaves a box that already fits', () => {
    const box = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }
    expect(clampBox(box)).toEqual(box)
  })

  it('pulls a negative corner to 0 and keeps the far edge inside', () => {
    const result = clampBox({ x: -0.2, y: -0.1, width: 0.5, height: 0.5 })
    expect(result.x).toBe(0)
    expect(result.y).toBe(0)
    expect(result.width).toBeLessThanOrEqual(1)
  })

  it('cuts a box that runs past the right and bottom edges', () => {
    const result = clampBox({ x: 0.8, y: 0.9, width: 0.5, height: 0.5 })
    expect(result.x + result.width).toBeCloseTo(1)
    expect(result.y + result.height).toBeCloseTo(1)
  })
})

describe('boxFromDrag', () => {
  const expected = { x: 0.2, y: 0.3, width: 0.3, height: 0.2 }

  it.each([
    ['down and right', { x: 0.2, y: 0.3 }, { x: 0.5, y: 0.5 }],
    ['down and left', { x: 0.5, y: 0.3 }, { x: 0.2, y: 0.5 }],
    ['up and right', { x: 0.2, y: 0.5 }, { x: 0.5, y: 0.3 }],
    ['up and left', { x: 0.5, y: 0.5 }, { x: 0.2, y: 0.3 }],
  ])('draws the same box when dragging %s', (name, start, end) => {
    const box = boxFromDrag(start, end)
    expect(box.x).toBeCloseTo(expected.x)
    expect(box.y).toBeCloseTo(expected.y)
    expect(box.width).toBeCloseTo(expected.width)
    expect(box.height).toBeCloseTo(expected.height)
  })

  it('clamps a drag that starts or ends outside the photo', () => {
    const box = boxFromDrag({ x: -0.3, y: 0.5 }, { x: 1.4, y: 1.2 })
    expect(box).toEqual({ x: 0, y: 0.5, width: 1, height: 0.5 })
  })

  it('never returns a negative or over 1 box', () => {
    const box = boxFromDrag({ x: 2, y: -2 }, { x: -2, y: 2 })
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(1)
    expect(box.y + box.height).toBeLessThanOrEqual(1)
  })

  it('ignores a tap (same point)', () => {
    expect(boxFromDrag({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 })).toBeNull()
  })

  it('ignores a tiny drag', () => {
    expect(boxFromDrag({ x: 0.5, y: 0.5 }, { x: 0.51, y: 0.52 })).toBeNull()
  })

  it('ignores a drag that is thin in only one direction', () => {
    expect(boxFromDrag({ x: 0.2, y: 0.5 }, { x: 0.8, y: 0.51 })).toBeNull()
  })
})

describe('moveBox', () => {
  const box = { x: 0.4, y: 0.4, width: 0.2, height: 0.2 }

  it('moves the box by the given amount', () => {
    const moved = moveBox(box, 0.1, -0.1)
    expect(moved.x).toBeCloseTo(0.5)
    expect(moved.y).toBeCloseTo(0.3)
    expect(moved.width).toBe(0.2)
  })

  it('stops at the left and top edges', () => {
    const moved = moveBox(box, -1, -1)
    expect(moved).toEqual({ x: 0, y: 0, width: 0.2, height: 0.2 })
  })

  it('stops at the right and bottom edges without shrinking', () => {
    const moved = moveBox(box, 1, 1)
    expect(moved.x).toBeCloseTo(0.8)
    expect(moved.y).toBeCloseTo(0.8)
    expect(moved.width).toBe(0.2)
    expect(moved.height).toBe(0.2)
  })
})

describe('resizeBox', () => {
  const box = { x: 0.2, y: 0.2, width: 0.3, height: 0.3 }

  it('grows and shrinks from the top left corner', () => {
    const bigger = resizeBox(box, 0.1, 0.2)
    expect(bigger.width).toBeCloseTo(0.4)
    expect(bigger.height).toBeCloseTo(0.5)
    expect(bigger.x).toBe(0.2)
    expect(bigger.y).toBe(0.2)
  })

  it('does not shrink below the minimum size', () => {
    const smaller = resizeBox(box, -1, -1)
    expect(smaller.width).toBeCloseTo(0.03)
    expect(smaller.height).toBeCloseTo(0.03)
  })

  it('does not grow past the photo edge', () => {
    const bigger = resizeBox(box, 1, 1)
    expect(bigger.x + bigger.width).toBeCloseTo(1)
    expect(bigger.y + bigger.height).toBeCloseTo(1)
  })
})

describe('pointToFraction', () => {
  const rect = { left: 100, top: 50, width: 200, height: 100 }

  it('turns a pointer position into fractions of the photo', () => {
    expect(pointToFraction({ clientX: 200, clientY: 100 }, rect)).toEqual({ x: 0.5, y: 0.5 })
  })

  it('clamps a pointer outside the photo', () => {
    expect(pointToFraction({ clientX: 0, clientY: 500 }, rect)).toEqual({ x: 0, y: 1 })
    expect(pointToFraction({ clientX: 900, clientY: -20 }, rect)).toEqual({ x: 1, y: 0 })
  })
})
