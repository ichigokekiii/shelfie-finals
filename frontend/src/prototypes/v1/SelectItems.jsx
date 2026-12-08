import { useState } from 'react'
import { sampleUpload } from '../sampleData'
import Header from './Header'
import SelectionBox from './SelectionBox'

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1)
}

function SelectItems() {
  // The mockup starts with every item ticked except the last one.
  const [selectedIds, setSelectedIds] = useState([20, 21, 22])
  const selectedCount = selectedIds.length

  function toggleItem(id) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id))
      return
    }
    setSelectedIds([...selectedIds, id])
  }

  return (
    <section aria-labelledby="v1-select-title" className="border-t border-stone-200 bg-paper">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <h1 id="v1-select-title" className="text-3xl font-bold tracking-tight sm:text-5xl">
          New listing
        </h1>
        <p className="mt-3 text-lg">Step 1 of 2: Select items</p>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
          {/* "relative" makes the outlines position themselves against the photo. */}
          <div className="relative">
            <img
              src={sampleUpload.image_url}
              alt="Your uploaded photo of a shelf with a jacket, textbook, kettle and plant"
              className="block h-auto w-full rounded-2xl"
            />
            {sampleUpload.candidates.map((candidate) => (
              <SelectionBox
                key={candidate.id}
                candidate={candidate}
                name={capitalize(candidate.label)}
                isSelected={selectedIds.includes(candidate.id)}
                onToggle={toggleItem}
              />
            ))}
          </div>

          <div>
            <fieldset>
              <legend className="text-stone-700">Tick the items you want to sell.</legend>
              <ul className="mt-3">
                {sampleUpload.candidates.map((candidate) => (
                  <li key={candidate.id}>
                    <label className="flex min-h-14 cursor-pointer items-center gap-4 text-lg">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(candidate.id)}
                        onChange={() => toggleItem(candidate.id)}
                        className="size-6 shrink-0 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      />
                      <span className="min-w-0 wrap-anywhere">{capitalize(candidate.label)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>

            <button
              type="button"
              className="mt-1 min-h-11 font-medium text-brand underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand"
            >
              Add a box by hand
            </button>

            {/* aria-live makes screen readers announce the new count. */}
            <p aria-live="polite" className="mt-4 font-semibold">
              {selectedCount} of {sampleUpload.candidates.length} selected
            </p>

            <button
              type="button"
              disabled={selectedCount === 0}
              className="mt-3 min-h-14 w-full rounded-lg bg-brand text-lg font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-700"
            >
              Next
            </button>
            {selectedCount === 0 && <p className="mt-2 text-sm">Select at least one item to continue.</p>}

            <button
              type="button"
              className="mt-2 min-h-11 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand"
            >
              Upload a different photo
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SelectItems
