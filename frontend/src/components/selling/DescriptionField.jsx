import FieldError from './FieldError'

function DescriptionField({ value, onChange, error }) {
  return (
    <div>
      <label htmlFor="description" className="block text-sm text-muted">
        Description
      </label>
      <textarea
        id="description"
        name="description"
        rows="4"
        value={value}
        onChange={onChange}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'description-error' : undefined}
        className="mt-1 block w-full border-b border-stone-500 bg-transparent py-2 font-serif text-lg caret-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-danger"
      />
      <FieldError name="description" message={error} />
    </div>
  )
}

export default DescriptionField
