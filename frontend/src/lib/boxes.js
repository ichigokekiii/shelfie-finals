// Helpers for boxes drawn on a photo.
// A box is { x, y, width, height }. Every number is a fraction of the photo from 0 to 1,
// so the box stays on its object at any photo size.

// The smallest side a drawn box may have. A tap or a 1 px drag is smaller, so it is ignored.
export const MIN_SIZE = 0.03

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

// Pulls a box back inside the photo.
export function clampBox(box) {
  const x = clamp(box.x, 0, 1)
  const y = clamp(box.y, 0, 1)
  return {
    x,
    y,
    width: clamp(box.width, 0, 1 - x),
    height: clamp(box.height, 0, 1 - y),
  }
}

// Turns the point where a drag started and the point where it ended into a box.
// It works in all four drag directions. Returns null when the box would be too small.
export function boxFromDrag(start, end) {
  const startX = clamp(start.x, 0, 1)
  const startY = clamp(start.y, 0, 1)
  const endX = clamp(end.x, 0, 1)
  const endY = clamp(end.y, 0, 1)

  const box = {
    x: Math.min(startX, endX),
    y: Math.min(startY, endY),
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY),
  }

  if (box.width < MIN_SIZE || box.height < MIN_SIZE) {
    return null
  }
  return box
}

// Slides a box without changing its size. It stops at the edges of the photo.
export function moveBox(box, dx, dy) {
  return {
    ...box,
    x: clamp(box.x + dx, 0, 1 - box.width),
    y: clamp(box.y + dy, 0, 1 - box.height),
  }
}

// Changes the size from the bottom right corner. The top left corner stays where it is.
// The box never gets smaller than MIN_SIZE or runs past the edge.
export function resizeBox(box, dw, dh) {
  return {
    ...box,
    width: clamp(box.width + dw, MIN_SIZE, 1 - box.x),
    height: clamp(box.height + dh, MIN_SIZE, 1 - box.y),
  }
}

// Turns a pointer event and the photo's on-screen rectangle (getBoundingClientRect)
// into a point in fractions. A pointer outside the photo is held at the nearest edge.
export function pointToFraction(event, rect) {
  return {
    x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
  }
}
