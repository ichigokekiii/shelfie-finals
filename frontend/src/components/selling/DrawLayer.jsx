import { useState } from 'react'
import { boxFromDrag, moveBox, pointToFraction, resizeBox } from '../../lib/boxes'

// How far one arrow key press moves or resizes the keyboard box, as a fraction of the photo.
const KEY_STEP = 0.02
// The box that appears in the middle of the photo when the seller presses Enter.
const CENTRED_BOX = { x: 0.3, y: 0.3, width: 0.4, height: 0.4 }

function toStyle(box) {
  return {
    left: `${box.x * 100}%`,
    top: `${box.y * 100}%`,
    width: `${box.width * 100}%`,
    height: `${box.height * 100}%`,
  }
}

// A transparent layer over the photo for drawing a new box. Drag with a mouse or a finger,
// or use the keyboard: Enter adds a box in the middle, arrow keys move it, Shift plus arrow
// keys resize it, Enter keeps it, and Delete or Escape throws it away.
function DrawLayer({ onAddBox, disabled }) {
  // The surface is its own component, so turning drawing off clears a drag in progress.
  if (disabled) {
    return null
  }
  return <DrawSurface onAddBox={onAddBox} />
}

function percent(fraction) {
  return `${Math.round(fraction * 100)}%`
}

function describe(box) {
  return `Box: ${percent(box.x)} from the left, ${percent(box.y)} from the top, ${percent(box.width)} wide and ${percent(box.height)} tall.`
}

function DrawSurface({ onAddBox }) {
  // The point where the drag started and where it is now, both in fractions of the photo.
  const [drag, setDrag] = useState(null)
  const [keyboardBox, setKeyboardBox] = useState(null)

  function handlePointerDown(event) {
    // Only the first finger or the left mouse button draws. A second finger or a right click does not.
    if (!event.isPrimary || event.button !== 0) {
      return
    }
    const point = pointToFraction(event, event.currentTarget.getBoundingClientRect())
    // Pointer capture keeps the move and up events coming even if the finger leaves the layer.
    event.currentTarget.setPointerCapture?.(event.pointerId)
    setDrag({ start: point, end: point })
  }

  function handlePointerMove(event) {
    if (!drag) {
      return
    }
    const end = pointToFraction(event, event.currentTarget.getBoundingClientRect())
    setDrag({ ...drag, end })
  }

  function handlePointerUp(event) {
    if (!drag) {
      return
    }
    const end = pointToFraction(event, event.currentTarget.getBoundingClientRect())
    const box = boxFromDrag(drag.start, end)
    setDrag(null)
    // A tap or a tiny drag gives no box, so nothing is added.
    if (box) {
      onAddBox(box)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (!keyboardBox) {
        setKeyboardBox(CENTRED_BOX)
        return
      }
      onAddBox(keyboardBox, { byKeyboard: true })
      setKeyboardBox(null)
      return
    }

    if (event.key === 'Escape') {
      setDrag(null)
    }

    if (!keyboardBox) {
      return
    }

    if (event.key === 'Delete' || event.key === 'Backspace' || event.key === 'Escape') {
      event.preventDefault()
      setKeyboardBox(null)
      return
    }

    const steps = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }
    const step = steps[event.key]
    if (!step) {
      return
    }
    event.preventDefault()
    const [dx, dy] = step
    setKeyboardBox(event.shiftKey ? resizeBox(keyboardBox, dx, dy) : moveBox(keyboardBox, dx, dy))
  }

  const draggedBox = drag && {
    x: Math.min(drag.start.x, drag.end.x),
    y: Math.min(drag.start.y, drag.end.y),
    width: Math.abs(drag.end.x - drag.start.x),
    height: Math.abs(drag.end.y - drag.start.y),
  }
  const previewBox = keyboardBox ?? draggedBox

  return (
    // touch-action: none stops the browser scrolling the page while a finger draws.
    <div
      tabIndex={0}
      role="application"
      aria-label="Drawing area. Drag to draw a box. Or press Enter to add a box, use the arrow keys to move it, Shift plus arrow keys to resize it, Enter to keep it and Delete to remove it."
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDrag(null)}
      onKeyDown={handleKeyDown}
      onBlur={() => setKeyboardBox(null)}
      className="absolute inset-0 cursor-crosshair touch-none rounded-xl bg-ink/20 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <p className="pointer-events-none absolute inset-x-2 top-2 rounded bg-white/90 px-2 py-1 text-xs text-ink">
        Drag to draw a box. With a keyboard, press Enter, then use the arrow keys to move it and Shift plus arrow keys to resize it. Press Enter to keep it.
      </p>
      {/* Screen readers hear the box position and size after each key press. */}
      <p role="status" className="sr-only">
        {keyboardBox ? describe(keyboardBox) : ''}
      </p>
      {previewBox && (
        <div
          data-testid={keyboardBox ? 'keyboard-box' : 'drag-box'}
          style={toStyle(previewBox)}
          className="pointer-events-none absolute rounded-md border-4 border-dashed border-brand bg-white/30"
        />
      )}
    </div>
  )
}

export default DrawLayer
