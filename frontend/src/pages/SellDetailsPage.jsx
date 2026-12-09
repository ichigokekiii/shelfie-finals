import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { getCategories } from '../api/categories'
import { publishItems } from '../api/uploads'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import emptyListingValues from '../components/selling/emptyListingValues'
import ItemCrop from '../components/selling/ItemCrop'
import ListingFields from '../components/selling/ListingFields'
import { primaryLink, textLink } from '../components/linkStyles'
import Spinner from '../components/Spinner'
import readItemErrors, { readFirstMessage } from '../lib/readItemErrors'
import readServerErrors from '../lib/readServerErrors'

// A new item starts with the detected label as its title, with a capital first letter.
function startingValues(candidate) {
  const title = candidate.label.charAt(0).toUpperCase() + candidate.label.slice(1)

  return { ...emptyListingValues, title }
}

// The form shows pesos. The server stores whole centavos. An empty field stays empty, so the
// server can say it is missing.
function toCentavos(pesos) {
  return pesos === '' ? null : Math.round(Number(pesos) * 100)
}

// One item of the publish request. A box drawn by hand has an id like "hand-1" and no
// candidate_id. A found item has the number the server gave it.
function buildPublishItem(item, values, box) {
  const body = {
    box,
    title: values.title,
    description: values.description,
    condition: values.condition,
    price_centavos: toCentavos(values.price_pesos),
    category_id: values.category_id === '' ? null : Number(values.category_id),
  }
  return typeof item.id === 'number' ? { candidate_id: item.id, ...body } : body
}

// The server names the price field price_centavos, but the form field is price_pesos.
function toFormFieldErrors(serverErrors) {
  const { price_centavos: price, ...rest } = serverErrors
  return price ? { ...rest, price_pesos: price } : rest
}

// The fields the form shows a message for. Any other server message goes in the item's summary.
const formFields = ['title', 'description', 'category_id', 'price_pesos']

// Messages about an item that no field shows, such as a box or candidate problem.
function otherMessages(errors) {
  return Object.entries(errors ?? {}).filter(([field, message]) => message && !formFields.includes(field))
}

function hasMessages(errors) {
  return Object.values(errors ?? {}).some(Boolean)
}

// Step 2: one selected item at a time, then publish them all.
export default function SellDetailsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const headingRef = useRef(null)
  // The idempotency key of the publish attempt in progress, so a retry can reuse it.
  const keyRef = useRef(null)
  // True from the click until the answer comes back, so a fast double click sends one request.
  const isSendingRef = useRef(false)

  // Opened directly, with no photo from step 1, there are no items and the page says so.
  const upload = location.state?.upload ?? null
  const drawn = location.state?.drawn ?? []
  const allItems = [...(upload?.candidates ?? []), ...drawn]
  const selectedIds = location.state?.selectedIds ?? []
  const items = allItems.filter((item) => selectedIds.includes(item.id))

  const [index, setIndex] = useState(0)
  // What the seller typed and the boxes they adjusted, saved under each item's id so moving
  // between items keeps them.
  const [drafts, setDrafts] = useState(location.state?.drafts ?? {})
  const [boxes, setBoxes] = useState(location.state?.boxes ?? {})
  // Messages per item id and field name, from the server or from the fields' own checks.
  const [errorsById, setErrorsById] = useState({})
  const [formError, setFormError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [published, setPublished] = useState(null)
  const [categories, setCategories] = useState(null)
  const [categoriesFailed, setCategoriesFailed] = useState(false)
  // Changing this number loads the categories again, for the Retry button.
  const [attempt, setAttempt] = useState(0)

  // The category dropdown needs the real categories. The cleanup ignores a late answer.
  useEffect(() => {
    let isCancelled = false
    setCategoriesFailed(false)
    getCategories()
      .then((loaded) => !isCancelled && setCategories(loaded))
      .catch(() => !isCancelled && setCategoriesFailed(true))
    return () => {
      isCancelled = true
    }
  }, [attempt])

  if (published) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">Published</h1>
          <p className="mt-4 text-lg text-muted">
            {published.length === 1 ? 'Your listing is live.' : `Your ${published.length} listings are live.`}
          </p>
          <ul className="mt-6 space-y-1 font-serif text-xl">
            {published.map((listing) => (
              <li key={listing.id}>
                <Link to={`/listings/${listing.id}`} className={textLink}>
                  {listing.title}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6">
            <Link to="/sell" className={primaryLink}>
              Sell another photo
            </Link>
            <Link to="/me/listings" className={textLink}>
              See my listings
            </Link>
          </div>
        </div>
      </AppLayout>
    )
  }

  if (items.length === 0) {
    return (
      <AppLayout>
        <EmptyState
          headingLevel="h1"
          title="No items picked"
          message="Go back and pick at least one item from your photo."
          action={
            <Link to="/sell" className={primaryLink}>
              Back to the photo
            </Link>
          }
        />
      </AppLayout>
    )
  }

  if (categoriesFailed) {
    return (
      <AppLayout>
        <ErrorMessage message="We could not load the categories." onRetry={() => setAttempt(attempt + 1)} />
      </AppLayout>
    )
  }

  if (!categories) {
    return (
      <AppLayout>
        <Spinner label="Loading the form" />
      </AppLayout>
    )
  }

  const item = items[index]
  const values = drafts[item.id] ?? startingValues(item)
  const box = boxes[item.id] ?? item.box
  const isLast = index === items.length - 1

  // An edit changes what would be sent, so the next attempt must be a new one.
  function changeDraft(nextValues) {
    keyRef.current = null
    setDrafts({ ...drafts, [item.id]: nextValues })
  }

  function changeBox(nextBox) {
    keyRef.current = null
    setBoxes({ ...boxes, [item.id]: nextBox })
  }

  function showItem(nextIndex) {
    setIndex(nextIndex)
    // Moving focus to the item's heading also scrolls back to the top of the new item.
    headingRef.current.focus()
  }

  function goBack() {
    if (index > 0) {
      showItem(index - 1)
      return
    }
    const cameBack = { upload: location.state?.upload, selectedIds, drawn, drafts, boxes }
    navigate('/sell', { state: cameBack })
  }

  // Pressing Enter in a field submits the form, which here means "next item".
  function handleSubmit(event) {
    event.preventDefault()
    if (!isLast) {
      showItem(index + 1)
    }
  }

  async function handlePublish() {
    if (isSendingRef.current) {
      return
    }
    isSendingRef.current = true
    setIsSending(true)
    setFormError('')

    // One key per attempt. After a network failure the same key is sent again, so the server
    // can tell it is a retry and not a second publish.
    keyRef.current ??= crypto.randomUUID()
    const body = items.map((each) =>
      buildPublishItem(each, drafts[each.id] ?? startingValues(each), boxes[each.id] ?? each.box),
    )

    try {
      const listings = await publishItems(upload.id, body, keyRef.current)
      setPublished(listings)
    } catch (error) {
      showPublishError(error)
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  function showPublishError(error) {
    if (error.response?.status === 422) {
      // The server checked the details and created nothing. The seller will fix them, so the
      // next attempt gets a new key.
      keyRef.current = null
      const byIndex = readItemErrors(error)
      const nextErrors = {}
      for (const [itemIndex, serverErrors] of Object.entries(byIndex)) {
        const failedItem = items[itemIndex]
        if (failedItem) {
          nextErrors[failedItem.id] = toFormFieldErrors(serverErrors)
        }
      }
      setErrorsById(nextErrors)
      // With nothing tied to an item, show what the server said so the seller is not left guessing.
      setFormError(
        Object.keys(nextErrors).length > 0
          ? 'Fix the items marked "Needs fixing", then publish again.'
          : readFirstMessage(error) || 'Something went wrong. Please try again.',
      )
      const firstFailed = items.findIndex((each) => hasMessages(nextErrors[each.id]))
      if (firstFailed >= 0) {
        showItem(firstFailed)
      }
      return
    }

    if (error.response?.status === 409) {
      setFormError('This photo was already published. Check your listings.')
      return
    }
    setFormError(readServerErrors(error).formError)
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h1>
          <p className="text-muted">Step 2 of 2: Details</p>
        </div>

        {items.length > 1 && (
          <ol className="mt-4 flex flex-wrap gap-2">
            {items.map((each, position) => (
              <li key={each.id}>
                <button
                  type="button"
                  aria-current={position === index ? 'true' : undefined}
                  onClick={() => showItem(position)}
                  className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    position === index ? 'border-brand bg-brand text-white' : 'border-stone-400 hover:border-brand'
                  }`}
                >
                  Item {position + 1}: {each.label}
                  {hasMessages(errorsById[each.id]) && (
                    <span className="ml-2 rounded-full bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                      Needs fixing
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        )}

        {formError && (
          <p role="alert" className="mt-4 text-danger">
            {formError}
          </p>
        )}

        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-4 font-serif text-2xl wrap-anywhere focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          Item {index + 1} of {items.length}: {item.label}
        </h2>

        {otherMessages(errorsById[item.id]).length > 0 && (
          <ul className="mt-2 text-danger">
            {otherMessages(errorsById[item.id]).map(([field, message]) => (
              <li key={field}>{field === 'item' ? message : `${field}: ${message}`}</li>
            ))}
          </ul>
        )}

        <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-start">
          <ItemCrop imageUrl={upload.image_url} label={item.label} box={box} onChange={changeBox} />

          <form onSubmit={handleSubmit} noValidate>
            {/* The key gives each item fresh fields. */}
            <ListingFields
              key={item.id}
              categories={categories}
              values={values}
              onChange={changeDraft}
              errors={errorsById[item.id] ?? {}}
              onErrorsChange={(nextErrors) => setErrorsById({ ...errorsById, [item.id]: nextErrors })}
            />

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <Button variant="secondary" onClick={goBack}>
                Back
              </Button>
              <div className="flex flex-wrap gap-3">
                {!isLast && (
                  // The key stops React from reusing this button for another one.
                  <Button key="next" type="submit">
                    Next item
                  </Button>
                )}
                <Button key="publish" disabled={isSending} onClick={handlePublish}>
                  {isSending ? 'Publishing...' : 'Publish all'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}
