import { useRef, useState } from 'react'
import { moveBox, pointToFraction, resizeBox } from '../../lib/boxes'

// How far one arrow key press moves or resizes the box, as a fraction of the photo.
const KEY_STEP = 0.02

// Shows the whole photo with the item's box on it. Drag the box to move it, drag the corner
// handle to resize it, or focus the box and use the arrow keys (Shift plus arrows resize).
// A small preview underneath shows the photo that the listing will get.
// box is { x, y, width, height } in fractions. onChange gets the new box.
function ItemCrop({ imageUrl, label, box, onChange }) {
  const frameRef = useRef(null)
  // What the current drag started from: the pointer position, the box and what is being dragged.
  const dragRef = useRef(null)
  // Width divided by height of the photo. It shapes the preview. Photos start as 4 by 3.
  const [photoShape, setPhotoShape] = useState(4 / 3)

  function startDrag(event, mode) {
    // The handle sits inside the box. Stopping the event keeps the box from also starting a move.
    event.stopPropagation()
    // Pointer capture keeps the move and up events coming even if the finger leaves the element.
    event.currentTarget.setPointerCapture?.(event.pointerId)
    const start = pointToFraction(event, frameRef.current.getBoundingClientRect())
    dragRef.current = { mode, start, startBox: box }
  }

  function drag(event) {
    event.stopPropagation()
    const current = dragRef.current
    if (!current) {
      return
    }
    const point = pointToFraction(event, frameRef.current.getBoundingClientRect())
    const dx = point.x - current.start.x
    const dy = point.y - current.start.y
    onChange(current.mode === 'move' ? moveBox(current.startBox, dx, dy) : resizeBox(current.startBox, dx, dy))
  }

  function endDrag(event) {
    event.stopPropagation()
    dragRef.current = null
  }

  function handleKeyDown(event) {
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
    // Without this the arrow keys would also scroll the page.
    event.preventDefault()
    const [dx, dy] = step
    onChange(event.shiftKey ? resizeBox(box, dx, dy) : moveBox(box, dx, dy))
  }

  const previewShape = (box.width * photoShape) / box.height

  return (
    <div>
      <div ref={frameRef} data-testid="crop-frame" className="relative mx-auto w-full max-w-xl overflow-hidden rounded-xl bg-line select-none">
        <img
          src={imageUrl}
          alt="Your photo, with the box around the item"
          className="block h-auto w-full"
          draggable="false"
          onLoad={(event) => setPhotoShape(event.target.naturalWidth / event.target.naturalHeight || 4 / 3)}
        />
        {/* touch-action: none stops the page scrolling while a finger drags the box. The huge
            shadow darkens everything outside the box. */}
        <div
          role="application"
          tabIndex={0}
          aria-label={`Crop box for the ${label}. Drag to move it. Use the arrow keys to move it and Shift plus arrow keys to resize it.`}
          onPointerDown={(event) => startDrag(event, 'move')}
          onPointerMove={drag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={handleKeyDown}
          style={{
            left: `${box.x * 100}%`,
            top: `${box.y * 100}%`,
            width: `${box.width * 100}%`,
            height: `${box.height * 100}%`,
          }}
          className="absolute cursor-move touch-none border-4 border-brand shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <div
            data-testid="crop-handle"
            aria-hidden="true"
            onPointerDown={(event) => startDrag(event, 'resize')}
            onPointerMove={drag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute right-0 bottom-0 flex size-9 cursor-nwse-resize touch-none items-end justify-end"
          >
            <span className="size-5 rounded-tl-md border-2 border-white bg-brand" />
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm text-muted">Photo for this listing</p>
      {/* The width is capped so a tall, thin item cannot grow taller than 8rem. */}
      <div
        className="mt-1 overflow-hidden rounded-lg bg-line"
        style={{ aspectRatio: previewShape, width: `min(100%, ${8 * previewShape}rem)` }}
      >
        {/* The photo is drawn larger than the frame, then slid so the box fills it. */}
        <img
          src={imageUrl}
          alt={`Preview of the ${label} listing photo`}
          className="block h-auto max-w-none"
          style={{ width: `${100 / box.width}%`, transform: `translate(${-box.x * 100}%, ${-box.y * 100}%)` }}
        />
      </div>
    </div>
  )
}

export default ItemCrop
