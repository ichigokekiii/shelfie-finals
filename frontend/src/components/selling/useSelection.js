import { useRef, useState } from 'react'

// "hand-3" has the number 3. No boxes gives 0.
function highestDrawnNumber(drawn) {
  return Math.max(0, ...drawn.map((item) => Number(item.id.replace('hand-', ''))))
}

// The items found in the photo, the boxes drawn by hand, the ticked items and the highlighted row.
function useSelection(foundCandidates, initialSelectedIds, initialDrawn = []) {
  const [drawn, setDrawn] = useState(initialDrawn)
  const [selectedIds, setSelectedIds] = useState(initialSelectedIds)
  // The item whose row is hovered or focused, so its outline can stand out.
  const [highlightedId, setHighlightedId] = useState(null)
  // Gives each drawn box its own id, even after another one was removed. It starts above the
  // highest number already used, because the selector can open again with some boxes missing.
  const nextDrawnNumber = useRef(highestDrawnNumber(initialDrawn) + 1)

  const candidates = [...foundCandidates, ...drawn]

  // The outlines and the checkboxes both use this, so they always agree.
  function toggle(id) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id))
      return
    }
    setSelectedIds([...selectedIds, id])
  }

  function selectAll() {
    setSelectedIds(candidates.map((item) => item.id))
  }

  function clear() {
    setSelectedIds([])
  }

  // A new box is ticked straight away, because the seller drew it on purpose.
  function addDrawn(box) {
    const id = `hand-${nextDrawnNumber.current}`
    nextDrawnNumber.current += 1
    setDrawn([...drawn, { id, label: 'Drawn by hand', source: 'manual', box }])
    setSelectedIds([...selectedIds, id])
    return id
  }

  function removeDrawn(id) {
    setDrawn(drawn.filter((item) => item.id !== id))
    setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id))
  }

  return {
    candidates,
    drawn,
    selectedIds,
    highlightedId,
    setHighlightedId,
    toggle,
    selectAll,
    clear,
    addDrawn,
    removeDrawn,
  }
}

export default useSelection
