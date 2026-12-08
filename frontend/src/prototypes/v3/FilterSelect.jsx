// A dropdown with its label inside the same box, to keep the filter bar compact.
function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="flex min-w-0 flex-col rounded-md border border-stone-300 bg-white px-2 pt-1 focus-within:outline-2 focus-within:outline-brand sm:flex-row sm:items-center sm:gap-1 sm:pt-0">
      <span className="text-xs text-stone-600">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full min-w-0 bg-white text-sm font-semibold outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default FilterSelect
