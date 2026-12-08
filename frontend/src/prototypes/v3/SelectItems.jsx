import { useState } from 'react'
import { sampleUpload } from '../sampleData'

const focusRing = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

// Boxes are fractions from 0 to 1, so percentages keep them on their objects at any photo size.
function boxStyle(box) {
  return {
    left: `${box.x * 100}%`,
    top: `${box.y * 100}%`,
    width: `${box.width * 100}%`,
    height: `${box.height * 100}%`,
  }
}

function SelectItems() {
  const { candidates, image_url: imageUrl } = sampleUpload
  const [selectedIds, setSelectedIds] = useState(candidates.map((candidate) => candidate.id))
  const selectedCount = selectedIds.length

  function toggle(id) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((selectedId) => selectedId !== id))
      return
    }
    setSelectedIds([...selectedIds, id])
  }

  return (
    <section aria-label="Select items" className="min-h-screen border-t-4 border-stone-900 bg-paper selection:bg-brand selection:text-white">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-stone-300 px-3 py-3 sm:px-4">
        <p className="text-xl font-extrabold tracking-tight">Shelfie</p>
        <h1 className="text-base font-bold">New listing: select items</h1>
        <p className="ml-auto rounded bg-stone-900 px-2 py-1 text-xs font-bold text-white">
          Step 1 of 2
        </p>
      </header>

      <div className="grid items-start gap-3 p-3 sm:p-4 md:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <div className="relative">
            <img
              src={imageUrl}
              alt="Your uploaded photo of a shelf with items to sell"
              className="block w-full rounded-lg"
            />
            {candidates.map((candidate, index) => (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={selectedIds.includes(candidate.id)}
                aria-label={`Item ${index + 1}: ${candidate.label}`}
                onClick={() => toggle(candidate.id)}
                style={boxStyle(candidate.box)}
                className={`group absolute rounded-md border-2 border-dashed border-stone-900 ring-2 ring-white aria-pressed:border-4 aria-pressed:border-solid aria-pressed:border-brand ${focusRing}`}
              >
                <span className="absolute top-0 left-0 flex size-6 items-center justify-center rounded-br-md bg-stone-900 text-xs font-bold text-white group-aria-pressed:bg-brand">
                  {index + 1}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-stone-700">
            Tap an outline or its row to include or leave out that item.
          </p>
        </div>

        <div className="rounded-lg border border-stone-300 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-stone-300 px-3 py-2">
            <p role="status" className="text-sm font-bold tabular-nums">
              {selectedCount} of {candidates.length} selected
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setSelectedIds(candidates.map((candidate) => candidate.id))}
                className={`h-9 rounded-md px-2 text-sm font-semibold text-brand underline underline-offset-4 ${focusRing}`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className={`h-9 rounded-md px-2 text-sm font-semibold text-brand underline underline-offset-4 ${focusRing}`}
              >
                None
              </button>
            </div>
          </div>

          <ul className="divide-y divide-stone-200">
            {candidates.map((candidate, index) => (
              <li key={candidate.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-stone-100 has-checked:bg-brand/10">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(candidate.id)}
                    onChange={() => toggle(candidate.id)}
                    className={`size-5 shrink-0 accent-brand ${focusRing}`}
                  />
                  <span className="w-4 text-sm font-bold tabular-nums">{index + 1}</span>
                  <span className="min-w-0 text-sm wrap-anywhere first-letter:uppercase">
                    {candidate.label}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="space-y-2 border-t border-stone-300 p-3">
            <button
              type="button"
              className={`h-10 w-full rounded-md border border-stone-400 text-sm font-semibold hover:bg-stone-100 ${focusRing}`}
            >
              Add a box by hand
            </button>
            <button
              type="button"
              className={`h-10 w-full rounded-md border border-stone-400 text-sm font-semibold hover:bg-stone-100 ${focusRing}`}
            >
              Upload a different photo
            </button>
          </div>

          {/* On phones this bar sticks to the bottom, so Next is always within reach. */}
          <div className="sticky bottom-0 rounded-b-lg border-t border-stone-300 bg-white p-3">
            <button
              type="button"
              disabled={selectedCount === 0}
              className={`h-11 w-full rounded-md bg-brand text-sm font-bold text-white tabular-nums disabled:bg-stone-200 disabled:text-stone-700 ${focusRing}`}
            >
              {selectedCount === 0 ? 'Select an item to continue' : `Next with ${selectedCount} selected`}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default SelectItems
