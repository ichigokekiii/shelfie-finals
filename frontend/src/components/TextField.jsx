export default function TextField({ label, name, type, value, onChange, error, autoComplete }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        className="w-full rounded-md border border-stone-500 bg-white px-3 py-3 caret-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-red-700"
      />
      {error && (
        <p id={`${name}-error`} className="mt-2 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}
