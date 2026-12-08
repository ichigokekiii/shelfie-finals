const conditionOptions = [
  { value: '', label: 'Any condition' },
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
]

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'cheapest', label: 'Lowest price' },
  { value: 'priciest', label: 'Highest price' },
]

const field =
  'mt-1 block min-h-11 w-full border-b border-stone-500 bg-transparent font-serif text-lg caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

// "filters" is one object. Changing a field sends back a copy with only that field replaced.
function FilterPanel({ id, filters, onChange, onClear }) {
  const { condition, minPrice, maxPrice, sort } = filters
  const isRangeBackwards = minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)

  function update(name, value) {
    onChange({ ...filters, [name]: value })
  }

  return (
    <div id={id} className="mt-4 rounded-xl border border-stone-200 p-4">
      <div className="grid grid-cols-2 items-end gap-x-6 gap-y-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <label className="col-span-2 text-sm text-stone-600 md:col-span-1">
          Condition
          <select
            value={condition}
            onChange={(event) => update('condition', event.target.value)}
            className={`${field} text-stone-900`}
          >
            {conditionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm text-stone-600">
          Lowest price (₱)
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(event) => update('minPrice', event.target.value)}
            className={`${field} text-stone-900`}
          />
        </label>
        <label className="min-w-0 text-sm text-stone-600">
          Highest price (₱)
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(event) => update('maxPrice', event.target.value)}
            className={`${field} text-stone-900`}
          />
        </label>
        <label className="text-sm text-stone-600">
          Sort by
          <select
            value={sort}
            onChange={(event) => update('sort', event.target.value)}
            className={`${field} text-stone-900`}
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={onClear}
          className="min-h-11 justify-self-start underline underline-offset-8 hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Clear filters
        </button>
      </div>
      {isRangeBackwards && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          The lowest price is above the highest price. Swap them to see listings.
        </p>
      )}
    </div>
  )
}

export default FilterPanel
