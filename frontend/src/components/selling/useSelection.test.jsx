import { act, renderHook } from '@testing-library/react'
import { expect, it } from 'vitest'
import useSelection from './useSelection'

const box = { x: 0.1, y: 0.1, width: 0.2, height: 0.2 }
const found = [{ id: 20, label: 'jacket', source: 'qwen', box }]

it('never reuses a drawn id after a box is removed and the selector is mounted again', () => {
  const first = renderHook(() => useSelection(found, [20]))
  act(() => first.result.current.addDrawn(box))
  act(() => first.result.current.addDrawn(box))
  act(() => first.result.current.removeDrawn('hand-1'))
  // Back from step 2 remounts the hook with only hand-2 left.
  const second = renderHook(() => useSelection(found, [20, 'hand-2'], first.result.current.drawn))
  act(() => second.result.current.addDrawn(box))
  const ids = second.result.current.drawn.map((item) => item.id)
  expect(ids).toEqual(['hand-2', 'hand-3'])
})
