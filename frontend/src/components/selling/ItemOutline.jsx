// One tappable outline on the photo. The box values are fractions from 0 to 1,
// so percentages keep the outline on its object at every photo size.
function ItemOutline({ candidate, number, isSelected, isHighlighted, onToggle }) {
  const { x, y, width, height } = candidate.box

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      aria-label={`Item ${number}: ${candidate.label}`}
      onClick={() => onToggle(candidate.id)}
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${width * 100}%`,
        height: `${height * 100}%`,
      }}
      className={`absolute cursor-pointer rounded-md focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ink focus-visible:ring-8 focus-visible:ring-white ${
        isSelected
          ? 'border-4 border-brand shadow-[0_0_0_2px_white]'
          : 'border-2 border-dashed border-brand bg-white/20'
      } ${isHighlighted ? 'bg-brand/25 outline-4 outline-offset-4 outline-ink' : ''}`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-1 right-1 flex size-6 items-center justify-center rounded-full border-2 border-brand font-serif text-sm font-bold sm:size-9 sm:text-lg ${
          isSelected ? 'bg-brand text-white' : 'bg-white text-brand'
        }`}
      >
        {number}
      </span>
    </button>
  )
}

export default ItemOutline
