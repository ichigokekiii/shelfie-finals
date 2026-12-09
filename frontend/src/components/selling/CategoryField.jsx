import { sampleCategories } from '../../sample/categories'
import FieldError from './FieldError'

function CategoryField({ value, onChange, error }) {
  return (
    <div>
      <label htmlFor="category_id" className="block text-sm text-muted">
        Category
      </label>
      <select
        id="category_id"
        name="category_id"
        value={value}
        onChange={onChange}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'category_id-error' : undefined}
        className="mt-1 block min-h-11 w-full border-b border-stone-500 bg-transparent py-2 font-serif text-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-invalid:border-danger"
      >
        <option value="">Choose a category</option>
        {sampleCategories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      <FieldError name="category_id" message={error} />
    </div>
  )
}

export default CategoryField
