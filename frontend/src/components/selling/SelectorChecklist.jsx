import Button from '../Button'

// The numbered checklist. Every row is a label, so tapping anywhere on the row ticks it.
// Boxes drawn by hand also get a Remove button.
function SelectorChecklist({ candidates, selection }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-muted">Tick the items you want to sell.</legend>
      <div className="flex justify-end gap-6">
        <Button variant="secondary" onClick={selection.selectAll}>
          Select all
        </Button>
        <Button variant="secondary" onClick={selection.clear}>
          Clear
        </Button>
      </div>
      <ul>
        {candidates.map((candidate, index) => (
          <li
            key={candidate.id}
            onMouseEnter={() => selection.setHighlightedId(candidate.id)}
            onMouseLeave={() => selection.setHighlightedId(null)}
            onFocus={() => selection.setHighlightedId(candidate.id)}
            onBlur={() => selection.setHighlightedId(null)}
            className="flex items-center border-t border-line"
          >
            <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-4 px-1 hover:bg-brand/10">
              <span aria-hidden="true" className="w-5 font-serif text-xl text-muted">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 font-serif text-2xl wrap-anywhere first-letter:uppercase">
                {candidate.label}
              </span>
              <input
                id={`select-${candidate.id}`}
                type="checkbox"
                checked={selection.selectedIds.includes(candidate.id)}
                onChange={() => selection.toggle(candidate.id)}
                className="size-6 shrink-0 accent-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
              />
            </label>
            {candidate.source === 'manual' && (
              <Button
                variant="secondary"
                aria-label={`Remove box ${index + 1}`}
                onClick={() => selection.removeDrawn(candidate.id)}
                className="ml-2 shrink-0"
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
    </fieldset>
  )
}

export default SelectorChecklist
