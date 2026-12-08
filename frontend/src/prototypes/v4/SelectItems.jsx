import { useState } from 'react'
import { sampleUpload } from '../sampleData'
import Header from './Header'
import ItemOutline from './ItemOutline'
import pageWidth from '../../components/pageWidth'

const secondaryButton =
  'min-h-11 min-w-11 underline underline-offset-8 hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand'

function SelectItems() {
  const { candidates, image_url: imageUrl } = sampleUpload
  // The last item starts unticked so both outline styles are visible.
  const [selectedIds, setSelectedIds] = useState(candidates.slice(0, -1).map((item) => item.id))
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
    <section
      aria-label="Select items"
      className="pb-16 selection:bg-brand selection:text-white"
    >
      <Header hasRule />

      <div className={`${pageWidth} pt-5`}>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h2>
          <p className="text-stone-600">Step 1 of 2: Select items</p>
        </div>

        <div className="mt-4 md:flex md:items-start md:gap-6 lg:gap-8">
          {/* The starting width is the allowed height times 4/3, the shape of the photo. It shrinks
              if the checklist needs room. This wrapper is always exactly as big as the photo,
              so the percentage outlines stay on it. */}
          <div className="relative md:min-w-0 md:shrink md:basis-[max(20rem,calc((100svh-11rem)*4/3))]">
            <img
              src={imageUrl}
              alt="Your uploaded photo of a shelf with items to sell"
              width="800"
              height="600"
              className="block h-auto w-full rounded-xl bg-stone-200"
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
              <legend className="text-stone-600">Tick the items you want to sell.</legend>
              <div className="flex justify-end gap-6">
                <button
                  type="button"
                  onClick={() => setSelectedIds(candidates.map((candidate) => candidate.id))}
                  className={secondaryButton}
                >
                  Select all
                </button>
                <button type="button" onClick={() => setSelectedIds([])} className={secondaryButton}>
                  Clear
                </button>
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
                    className="border-t border-stone-300"
                  >
                    <label className="flex min-h-14 cursor-pointer items-center gap-4 px-1 hover:bg-brand/10">
                      <span aria-hidden="true" className="w-5 font-serif text-xl text-stone-600">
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

            <div className="border-t border-stone-300 pt-1">
              <button type="button" className={secondaryButton}>
                Add a box by hand
              </button>
            </div>

            <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-4 border-t border-stone-900 bg-paper px-4 py-3 sm:-mx-6 sm:px-6 md:static md:mx-0 md:block md:px-0">
              <div aria-live="polite" className="min-w-0">
                <p className="font-serif text-xl tabular-nums md:text-2xl">
                  {count} of {candidates.length} selected
                </p>
                {count === 0 && (
                  <p id="v4-next-reason" className="text-sm text-stone-600">
                    Pick at least one item to continue.
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={count === 0}
                aria-describedby={count === 0 ? 'v4-next-reason' : undefined}
                className="min-h-12 shrink-0 rounded-full bg-brand px-10 text-lg font-semibold text-white hover:bg-stone-900 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600 md:mt-3 md:w-full"
              >
                Next
              </button>
            </div>

            <div className="mt-3">
              <button type="button" className={secondaryButton}>
                Upload a different photo
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SelectItems
