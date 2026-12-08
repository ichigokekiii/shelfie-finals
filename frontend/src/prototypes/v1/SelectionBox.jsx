// A tappable outline drawn over one detected item in the photo.
function SelectionBox({ candidate, name, isSelected, onToggle }) {
  // Percentages keep the outline on its object at every photo size.
  const position = {
    left: `${candidate.box.x * 100}%`,
    top: `${candidate.box.y * 100}%`,
    width: `${candidate.box.width * 100}%`,
    height: `${candidate.box.height * 100}%`,
  }

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`${name} in the photo`}
      onClick={() => onToggle(candidate.id)}
      style={position}
      className="absolute rounded-xl border-2 border-dashed border-stone-700 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-6 focus-visible:ring-stone-900 aria-pressed:border-4 aria-pressed:border-solid aria-pressed:border-brand"
    >
      {isSelected && (
        <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-brand text-white sm:size-7">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3 fill-none stroke-current stroke-3 sm:size-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
          </svg>
        </span>
      )}
    </button>
  )
}

export default SelectionBox
