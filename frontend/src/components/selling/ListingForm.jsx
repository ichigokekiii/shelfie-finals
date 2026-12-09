import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { createListing, deleteListing, markListingSold, updateListing } from '../../api/listings'
import readServerErrors from '../../lib/readServerErrors'
import Button from '../Button'
import { textLink } from '../linkStyles'
import checkListingField from './checkListingField'
import emptyListingValues from './emptyListingValues'
import ListingFields from './ListingFields'
import PhotoField from './PhotoField'

const checkedFields = ['title', 'description', 'category_id', 'price_pesos']

// The server names the price "price_centavos". The form shows it as pesos.
const serverFieldToFormField = { price_centavos: 'price_pesos' }
const formFields = ['title', 'description', 'category_id', 'condition', 'price_pesos', 'photo']

function valuesFrom(listing) {
  return {
    title: listing.title,
    description: listing.description,
    category_id: String(listing.category.id),
    condition: listing.condition,
    price_pesos: String(listing.price_centavos / 100),
  }
}

// Sorts the server's 422 messages into "beside a field" and "for the whole form".
function sortServerErrors(error) {
  const { fieldErrors, formError } = readServerErrors(error)
  const errors = {}
  let generalError = formError

  for (const [field, message] of Object.entries(fieldErrors)) {
    const formField = serverFieldToFormField[field] ?? field
    if (formFields.includes(formField)) {
      errors[formField] = message
    } else {
      generalError = generalError || message
    }
  }

  return { errors, generalError }
}

// One form for both cases: no "listing" means a new item.
function ListingForm({ categories, listing, onSaved, onDeleted }) {
  const [values, setValues] = useState(listing ? valuesFrom(listing) : emptyListingValues)
  const [photo, setPhoto] = useState(null)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  // "" while idle, otherwise what the form is doing: saving, selling or deleting.
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [isSold, setIsSold] = useState(listing?.status === 'sold')
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  // Counts the failed submits, so focus moves to the first wrong field each time.
  const [failedSubmits, setFailedSubmits] = useState(0)
  const formRef = useRef(null)
  const cancelDeleteRef = useRef(null)
  const deleteButtonRef = useRef(null)
  const shouldReturnFocus = useRef(false)
  const alertRef = useRef(null)
  const noticeRef = useRef(null)

  // The sold button disappears, so focus moves to the message. A new error gets focus too.
  useEffect(() => {
    if (notice === 'Marked as sold') {
      noticeRef.current?.focus()
    }
  }, [notice])

  useEffect(() => {
    if (formError) {
      alertRef.current?.focus()
    }
  }, [formError])

  useEffect(() => {
    if (failedSubmits > 0) {
      formRef.current.querySelector('[aria-invalid="true"]')?.focus()
    }
  }, [failedSubmits])

  // Opening the confirm puts focus on the safe choice. Closing it gives focus back.
  useEffect(() => {
    if (isConfirmingDelete) {
      cancelDeleteRef.current.focus()
    } else if (shouldReturnFocus.current) {
      shouldReturnFocus.current = false
      deleteButtonRef.current?.focus()
    }
  }, [isConfirmingDelete])

  function changeValues(nextValues) {
    setValues(nextValues)
    setNotice('')
  }

  function changePhoto(file) {
    setPhoto(file)
    setNotice('')
    setErrors((previous) => ({ ...previous, photo: '' }))
  }

  function findProblems() {
    const problems = {}
    for (const name of checkedFields) {
      const message = checkListingField(name, values[name])
      if (message) {
        problems[name] = message
      }
    }
    if (!listing && !photo) {
      problems.photo = 'Choose a photo.'
    }
    return problems
  }

  function showFailure(error) {
    const { errors: fieldErrors, generalError } = sortServerErrors(error)
    const forbidden = error.response?.status === 403
    setErrors(fieldErrors)
    setFormError(forbidden ? 'This is not your listing.' : generalError)
    if (Object.keys(fieldErrors).length > 0) {
      setFailedSubmits((count) => count + 1)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) {
      return
    }

    setNotice('')
    setFormError('')
    const problems = findProblems()
    setErrors(problems)
    if (Object.keys(problems).length > 0) {
      setFailedSubmits((count) => count + 1)
      return
    }

    setBusy('saving')
    try {
      // The API function wants the form's names for these.
      const apiValues = {
        title: values.title,
        description: values.description,
        condition: values.condition,
        price: values.price_pesos,
        categoryId: values.category_id,
        photo,
      }
      const saved = listing ? await updateListing(listing.id, apiValues) : await createListing(apiValues)
      setNotice('Listing saved')
      onSaved?.(saved)
    } catch (error) {
      showFailure(error)
    } finally {
      setBusy('')
    }
  }

  async function handleMarkSold() {
    if (busy) {
      return
    }

    setNotice('')
    setFormError('')
    setBusy('selling')
    try {
      const sold = await markListingSold(listing.id)
      setIsSold(true)
      setNotice('Marked as sold')
      onSaved?.(sold)
    } catch (error) {
      showFailure(error)
    } finally {
      setBusy('')
    }
  }

  async function handleDelete() {
    if (busy) {
      return
    }

    setNotice('')
    setFormError('')
    setBusy('deleting')
    try {
      await deleteListing(listing.id)
      onDeleted?.()
    } catch (error) {
      showFailure(error)
      setBusy('')
    }
  }

  function closeDeleteConfirm() {
    shouldReturnFocus.current = true
    setIsConfirmingDelete(false)
  }

  function handleConfirmKeyDown(event) {
    if (event.key === 'Escape' && !busy) {
      closeDeleteConfirm()
    }
  }

  const saveLabel = listing ? 'Save changes' : 'Publish'
  const savingLabel = listing ? 'Saving…' : 'Publishing…'

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
        {listing ? 'Edit listing' : 'Add an item'}
      </h1>

      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 grid gap-8 md:grid-cols-2 md:items-start"
      >
        <PhotoField currentUrl={listing?.images[0]?.url} onChange={changePhoto} error={errors.photo} />

        <div>
          <fieldset disabled={Boolean(busy)} className="min-w-0">
            <ListingFields
              categories={categories}
              values={values}
              onChange={changeValues}
              errors={errors}
              onErrorsChange={setErrors}
            />
          </fieldset>

          {formError && (
            <p ref={alertRef} tabIndex={-1} role="alert" className="mt-6 text-sm text-danger">
              {formError}
            </p>
          )}
          {notice && (
            <p ref={noticeRef} tabIndex={-1} role="status" className="mt-6 text-sm font-semibold text-brand">
              {notice}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <Link to={listing ? `/listings/${listing.id}` : '/sell'} className={textLink}>
              Cancel
            </Link>
            <Button type="submit" disabled={Boolean(busy)}>
              {busy === 'saving' ? savingLabel : saveLabel}
            </Button>
          </div>

          {listing && (
            <section aria-labelledby="owner-actions" className="mt-10 border-t border-line pt-6">
              <h2 id="owner-actions" className="text-sm text-muted">
                More actions
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {!isSold && (
                  <Button variant="ghost" onClick={handleMarkSold} disabled={Boolean(busy)}>
                    {busy === 'selling' ? 'Marking as sold…' : 'Mark as sold'}
                  </Button>
                )}
                {!isConfirmingDelete && (
                  <Button
                    ref={deleteButtonRef}
                    variant="ghost"
                    className="text-danger"
                    onClick={() => setIsConfirmingDelete(true)}
                    disabled={Boolean(busy)}
                  >
                    Delete listing
                  </Button>
                )}
              </div>

              {isConfirmingDelete && (
                <div
                  role="alertdialog"
                  aria-labelledby="delete-title"
                  aria-describedby="delete-message"
                  onKeyDown={handleConfirmKeyDown}
                  className="mt-4 rounded-xl border border-danger p-4"
                >
                  <h3 id="delete-title" className="font-semibold">
                    Delete this listing?
                  </h3>
                  <p id="delete-message" className="mt-1 text-sm text-muted">
                    This removes it for good. Buyers will no longer see it.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <Button ref={cancelDeleteRef} variant="ghost" onClick={closeDeleteConfirm} disabled={busy === 'deleting'}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleDelete}
                      disabled={busy === 'deleting'}
                      className="bg-danger hover:bg-danger/80"
                    >
                      {busy === 'deleting' ? 'Deleting…' : 'Yes, delete it'}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </form>
    </div>
  )
}

export default ListingForm
