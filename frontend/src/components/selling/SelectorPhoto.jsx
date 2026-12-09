import DrawLayer from './DrawLayer'
import ItemOutline from './ItemOutline'

// The photo with one tappable outline per item. This wrapper is always exactly as big as the
// photo, so the percentage outlines stay on it. On a tablet or desktop the starting width is
// the allowed height times 4/3, the shape of the sample photo.
function SelectorPhoto({ upload, selection, isDrawing, onAddBox }) {
  return (
    <div className="relative md:min-w-0 md:shrink md:basis-[max(20rem,calc((100svh-15rem)*4/3))]">
      <img
        src={upload.image_url}
        alt="A shelf with items to sell"
        width="800"
        height="600"
        className="block h-auto w-full rounded-xl bg-line"
      />
      {selection.candidates.map((candidate, index) => (
        <ItemOutline
          key={candidate.id}
          candidate={candidate}
          number={index + 1}
          isSelected={selection.selectedIds.includes(candidate.id)}
          isHighlighted={candidate.id === selection.highlightedId}
          onToggle={selection.toggle}
        />
      ))}
      <DrawLayer disabled={!isDrawing} onAddBox={onAddBox} />
    </div>
  )
}

export default SelectorPhoto
