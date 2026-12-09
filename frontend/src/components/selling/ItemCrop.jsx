// Shows only the part of the photo inside one item's box.
// The sample photo is 4 wide by 3 high, which gives the crop its shape.
function ItemCrop({ imageUrl, candidate }) {
  const { x, y, width, height } = candidate.box
  const shape = (width * 4) / (height * 3)

  return (
    // The width limit stops a tall, thin item from growing taller than half the screen.
    <div
      className="mx-auto w-full overflow-hidden rounded-xl bg-line"
      style={{ aspectRatio: shape, maxWidth: `calc(55svh * ${shape})` }}
    >
      {/* The photo is drawn larger than the frame, then slid so the box fills it. */}
      <img
        src={imageUrl}
        alt={`Your photo, cropped to the ${candidate.label}`}
        className="block h-auto max-w-none"
        style={{ width: `${100 / width}%`, transform: `translate(${-x * 100}%, ${-y * 100}%)` }}
      />
    </div>
  )
}

export default ItemCrop
