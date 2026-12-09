import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import emptyListingValues from '../components/selling/emptyListingValues'
import ItemCrop from '../components/selling/ItemCrop'
import ListingFields from '../components/selling/ListingFields'
import { sampleUpload } from '../sample/upload'

// A new item starts with the detected label as its title, with a capital first letter.
function startingValues(candidate) {
  const title = candidate.label.charAt(0).toUpperCase() + candidate.label.slice(1)

  return { ...emptyListingValues, title }
}

// Step 2: one selected item at a time.
export default function SellDetailsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const headingRef = useRef(null)
  // Opened directly, with nothing picked in step 1, the page shows every sample item.
  const selectedIds = location.state?.selectedIds ?? sampleUpload.candidates.map((item) => item.id)
  const items = sampleUpload.candidates.filter((item) => selectedIds.includes(item.id))
  const [index, setIndex] = useState(0)
  // What the seller typed, saved under each item's id so moving between items keeps it.
  const [drafts, setDrafts] = useState(location.state?.drafts ?? {})

  const item = items[index]
  const values = drafts[item.id] ?? startingValues(item)
  const isLast = index === items.length - 1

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
    navigate('/sell?state=select', { state: { selectedIds, drafts } })
  }

  // Pressing Enter in a field submits the form, which here means "next item".
  function handleSubmit(event) {
    event.preventDefault()
    if (!isLast) {
      showItem(index + 1)
    }
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-serif text-3xl leading-none tracking-tight sm:text-4xl">New listing</h1>
          <p className="text-muted">Step 2 of 2: Details</p>
        </div>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="mt-4 font-serif text-2xl wrap-anywhere focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          Item {index + 1} of {items.length}: {item.label}
        </h2>

        <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-start">
          <ItemCrop imageUrl={sampleUpload.image_url} candidate={item} />

          <form onSubmit={handleSubmit} noValidate>
            {/* The key gives each item fresh error messages. */}
            <ListingFields
              key={item.id}
              values={values}
              onChange={(nextValues) => setDrafts({ ...drafts, [item.id]: nextValues })}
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
                <Button key="publish" disabled aria-describedby="publish-note">
                  Publish all
                </Button>
              </div>
            </div>
            <p id="publish-note" className="mt-3 text-right text-sm text-muted">
              Publishing is not connected yet.
            </p>
          </form>
        </div>
      </div>
    </AppLayout>
  )
}
