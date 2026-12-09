import { useState } from 'react'
import TextField from '../TextField'
import CategoryField from './CategoryField'
import checkListingField from './checkListingField'
import ConditionField from './ConditionField'
import DescriptionField from './DescriptionField'

// The fields every listing needs. The parent owns the values. The messages are kept here
// unless the parent passes "errors" and "onErrorsChange" to own them too (the listing form
// does, so it can also show errors found on submit and errors from the server).
function ListingFields({ categories, values, onChange, errors: parentErrors, onErrorsChange }) {
  const [ownErrors, setOwnErrors] = useState({})
  const errors = parentErrors ?? ownErrors
  const setErrors = onErrorsChange ?? setOwnErrors

  function handleChange(event) {
    const { name, value } = event.target
    onChange({ ...values, [name]: value })
    setErrors({ ...errors, [name]: '' })
  }

  // In React, "blur" from any field inside also reaches this wrapper.
  function handleBlur(event) {
    const { name, value } = event.target
    setErrors({ ...errors, [name]: checkListingField(name, value) })
  }

  return (
    <div className="space-y-6" onBlur={handleBlur}>
      <TextField
        label="Title"
        name="title"
        type="text"
        value={values.title}
        onChange={handleChange}
        error={errors.title}
      />
      <DescriptionField value={values.description} onChange={handleChange} error={errors.description} />
      <CategoryField categories={categories} value={values.category_id} onChange={handleChange} error={errors.category_id} />
      <ConditionField value={values.condition} onChange={handleChange} />
      <TextField
        label="Price in pesos"
        name="price_pesos"
        type="number"
        value={values.price_pesos}
        onChange={handleChange}
        error={errors.price_pesos}
      />
    </div>
  )
}

export default ListingFields
