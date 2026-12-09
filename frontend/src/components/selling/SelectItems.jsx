import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../Button'
import ItemOutline from './ItemOutline'
import { textLink } from '../linkStyles'

// Step 1: the photo with an outline on each item, and a matching numbered checklist.
function SelectItems({ upload, initialSelectedIds, onNext }) {
  const { candidates, image_url: imageUrl } = upload
  const [selectedIds, setSelectedIds] = useState(initialSelectedIds)
  // The item whose row is hovered or focused, so its outline can stand out.
  const [highlightedId, setHighlightedId] = useState(null)
  const count = selectedIds.length

  // The outlines and the checkboxes both use this, so they always agree.
  function toggle(id) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id))
      return
    }
    setSelectedIds([...selectedIds, id])
  }

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h1>
        <p className="text-muted">Step 1 of 2: Select items</p>
      </div>
      <p className="mt-2 text-sm text-muted">This is a sample drawing with made-up items, not your photo.</p>

      <div className="mt-4 md:flex md:items-start md:gap-6 lg:gap-8">
        {/* The starting width is the allowed height times 4/3, the shape of the sample photo. It
            shrinks if the checklist needs room. This wrapper is always exactly as big as the
            photo, so the percentage outlines stay on it. */}
        <div className="relative md:min-w-0 md:shrink md:basis-[max(20rem,calc((100svh-15rem)*4/3))]">
          <img
            src={imageUrl}
            alt="A shelf with items to sell"
            width="800"
            height="600"
            className="block h-auto w-full rounded-xl bg-line"
          />
          {candidates.map((candidate, index) => (
            <ItemOutline
              key={candidate.id}
              candidate={candidate}
              number={index + 1}
              isSelected={selectedIds.includes(candidate.id)}
              isHighlighted={candidate.id === highlightedId}
              onToggle={toggle}
            />
          ))}
        </div>

        {/* "contents" removes this box on phones, so the bottom bar can stick while the photo
            is on screen. From tablet width up it is the sticky right column. */}
        <div className="contents md:sticky md:top-4 md:block md:min-w-72 md:flex-1 lg:min-w-88">
          <fieldset className="mt-6 min-w-0 md:mt-0">
            <legend className="text-muted">Tick the items you want to sell.</legend>
            <div className="flex justify-end gap-6">
              <Button variant="secondary" onClick={() => setSelectedIds(candidates.map((item) => item.id))}>
                Select all
              </Button>
              <Button variant="secondary" onClick={() => setSelectedIds([])}>
                Clear
              </Button>
            </div>
            {/* A long list scrolls by itself, which keeps Next on screen. */}
            <ul className="md:max-h-[40svh] md:overflow-y-auto">
              {candidates.map((candidate, index) => (
                <li
                  key={candidate.id}
                  onMouseEnter={() => setHighlightedId(candidate.id)}
                  onMouseLeave={() => setHighlightedId(null)}
                  onFocus={() => setHighlightedId(candidate.id)}
                  onBlur={() => setHighlightedId(null)}
                  className="border-t border-line"
                >
                  <label className="flex min-h-14 cursor-pointer items-center gap-4 px-1 hover:bg-brand/10">
                    <span aria-hidden="true" className="w-5 font-serif text-xl text-muted">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 font-serif text-2xl wrap-anywhere first-letter:uppercase">
                      {candidate.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(candidate.id)}
                      onChange={() => toggle(candidate.id)}
                      className="size-6 shrink-0 accent-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    />
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>

          <div className="border-t border-line pt-1">
            <Button variant="secondary" disabled aria-describedby="add-box-note">
              Add a box by hand
            </Button>
            <p id="add-box-note" className="pb-2 text-sm text-muted">
              Drawing your own box is not ready yet.
            </p>
          </div>

          <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-4 border-t border-ink bg-paper px-4 py-3 sm:-mx-6 sm:px-6 md:static md:mx-0 md:block md:px-0">
            <div aria-live="polite" className="min-w-0">
              <p className="font-serif text-xl tabular-nums md:text-2xl">
                {count} of {candidates.length} selected
              </p>
              {count === 0 && (
                <p id="next-reason" className="text-sm text-muted">
                  Pick at least one item to continue.
                </p>
              )}
            </div>
            <Button
              disabled={count === 0}
              aria-describedby={count === 0 ? 'next-reason' : undefined}
              onClick={() => onNext(selectedIds)}
              className="shrink-0 text-lg md:mt-3 md:w-full"
            >
              Next
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-6">
            <Link to="/sell" className={textLink}>
              Upload a different photo
            </Link>
            <Link to="/listings/new" className={textLink}>
              Add a single item by hand
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}

export default SelectItems
