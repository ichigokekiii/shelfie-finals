import Button from '../Button'
import { conditionLabels } from '../conditions'

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'cheapest', label: 'Lowest price' },
  { value: 'priciest', label: 'Highest price' },
]

const field =
  'mt-1 block min-h-11 w-full border-b border-stone-500 bg-transparent font-serif text-lg text-ink caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

// "filters" is one object. Changing a field sends back a copy with only that field replaced.
function FilterPanel({ id, filters, onChange, onClear }) {
  const { condition, minPrice, maxPrice, sort } = filters
  const isRangeBackwards = minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)

  function update(name, value) {
    onChange({ ...filters, [name]: value })
  }

  return (
    <div id={id} className="mt-4 rounded-xl border border-line p-4">
      <div className="grid grid-cols-2 items-end gap-x-6 gap-y-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto]">
        <label className="col-span-2 text-sm text-muted md:col-span-1">
          Condition
          <select value={condition} onChange={(event) => update('condition', event.target.value)} className={field}>
            <option value="">Any condition</option>
            {Object.entries(conditionLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="min-w-0 text-sm text-muted">
          Lowest price (₱)
          <input type="number" min="0" value={minPrice} onChange={(event) => update('minPrice', event.target.value)} className={field} />
        </label>
        <label className="min-w-0 text-sm text-muted">
          Highest price (₱)
          <input type="number" min="0" value={maxPrice} onChange={(event) => update('maxPrice', event.target.value)} className={field} />
        </label>
        <label className="text-sm text-muted">
          Sort by
          <select value={sort} onChange={(event) => update('sort', event.target.value)} className={field}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <Button variant="secondary" onClick={onClear} className="justify-self-start">Clear filters</Button>
      </div>
      {isRangeBackwards && (
        <p role="alert" className="mt-3 text-sm text-danger">
          The lowest price is above the highest price. Swap them to see listings.
        </p>
      )}
    </div>
  )
}

export default FilterPanel
