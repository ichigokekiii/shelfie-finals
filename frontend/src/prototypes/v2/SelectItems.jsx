import { useState } from 'react'
import { sampleUpload } from '../sampleData'
import Header from './Header'
import ItemOutline from './ItemOutline'

const secondaryButton =
  'py-2 text-lg underline underline-offset-8 hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand'

function SelectItems() {
  const { candidates, image_url: imageUrl } = sampleUpload
  // The last item starts unticked so both outline styles are visible.
  const [selectedIds, setSelectedIds] = useState(candidates.slice(0, -1).map((item) => item.id))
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
      className="mx-auto max-w-5xl px-5 pb-24 selection:bg-brand selection:text-white sm:px-10"
    >
      <Header />

      <h2 className="mt-10 font-serif text-5xl leading-none tracking-tight text-balance sm:mt-16 sm:text-7xl">
        What are you selling?
      </h2>
      <p className="mt-4 text-lg text-stone-600 sm:text-xl">
        Step 1 of 2: tap the items in your photo.
      </p>

      <div className="relative -mx-5 mt-8 sm:mx-0 sm:mt-12">
        <img
          src={imageUrl}
          alt="Your uploaded photo of a shelf with items to sell"
          width="800"
          height="600"
          className="block h-auto w-full bg-stone-200"
        />
        {candidates.map((candidate, index) => (
          <ItemOutline
            key={candidate.id}
            candidate={candidate}
            number={index + 1}
            isSelected={selectedIds.includes(candidate.id)}
            onToggle={toggle}
          />
        ))}
      </div>

      <fieldset className="mt-10 sm:mt-16">
        <legend className="sr-only">Items found in your photo</legend>
        <ul className="grid gap-x-16 sm:grid-cols-2">
          {candidates.map((candidate, index) => (
            <li key={candidate.id} className="border-t border-stone-300">
              <label className="flex cursor-pointer items-center gap-5 py-5">
                <span aria-hidden="true" className="w-6 font-serif text-2xl text-stone-600">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 font-serif text-2xl wrap-anywhere first-letter:uppercase sm:text-3xl">
                  {candidate.label}
                </span>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(candidate.id)}
                  onChange={() => toggle(candidate.id)}
                  className="size-7 shrink-0 accent-brand focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
                />
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-6 border-t border-stone-900 pt-8">
        <div aria-live="polite">
          <p className="font-serif text-3xl tabular-nums">
            {count} of {candidates.length} selected
          </p>
          {count === 0 && (
            <p className="mt-1 text-stone-600">Pick at least one item to continue.</p>
          )}
        </div>
        <button
          type="button"
          disabled={count === 0}
          className="w-full rounded-full bg-brand px-16 py-4 text-xl font-semibold text-white hover:bg-stone-900 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600 sm:w-auto"
        >
          Next
        </button>
      </div>

      <div className="mt-8 flex flex-wrap gap-x-10 gap-y-2">
        <button type="button" className={secondaryButton}>
          Add a box by hand
        </button>
        <button type="button" className={secondaryButton}>
          Upload a different photo
        </button>
      </div>
    </section>
  )
}

export default SelectItems
