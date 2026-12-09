// The four values the API accepts, with the words people read.
const conditions = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
]

function ConditionField({ value, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm text-muted">Condition</legend>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {conditions.map((condition) => (
          <label
            key={condition.value}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-stone-500 px-3 has-checked:border-brand has-checked:bg-brand has-checked:font-semibold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
          >
            {/* The real radio button is hidden from sight only. Keyboards still use it. */}
            <input
              type="radio"
              name="condition"
              value={condition.value}
              checked={value === condition.value}
              onChange={onChange}
              className="sr-only"
            />
            {condition.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default ConditionField
