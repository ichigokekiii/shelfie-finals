import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { markListingSold } from '../../api/listings'
import Button from '../Button'
import Card from '../Card'
import EmptyState from '../EmptyState'
import ErrorMessage from '../ErrorMessage'
import { primaryLink, textLink } from '../linkStyles'

function MyListings({ listings: firstListings }) {
  // A copy of the list, so a sold item can change on screen without loading the page again.
  const [listings, setListings] = useState(firstListings)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  // When the parent sends a new list, such as after loading from the server, show that one.
  useEffect(() => {
    setListings(firstListings)
  }, [firstListings])

  async function handleMarkSold(listing) {
    setBusyId(listing.id)
    setError('')
    try {
      const updated = await markListingSold(listing.id)
      // Show what the server answered, so the screen matches the database.
      setListings((current) => current.map((item) => (item.id === listing.id ? { ...item, ...updated } : item)))
    } catch {
      setError("Could not mark it as sold. Please try again.")
    } finally {
      setBusyId(null)
    }
  }

  if (listings.length === 0) {
    return (
      <EmptyState
        title="Nothing listed yet"
        message="Take one photo of your shelf and pick the things to sell."
        action={<Link to="/sell" className={primaryLink}>Sell an item</Link>}
      />
    )
  }

  return (
    <section aria-labelledby="my-listings-heading">
      <h2 id="my-listings-heading" className="sr-only">Your listings</h2>
      <div className="flex flex-wrap items-center justify-end gap-4">
        <Link to="/sell" className={primaryLink}>Sell an item</Link>
      </div>
      {error && <ErrorMessage message={error} />}

      <ul className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Card listing={listing} />
            {listing.is_hidden && (
              <p className="mt-1 inline-block rounded bg-line px-2 py-0.5 text-sm font-semibold">Hidden by admin</p>
            )}
            <div className="flex flex-wrap items-center gap-x-6">
              <Link to={`/listings/${listing.id}/edit`} aria-label={`Edit ${listing.title}`} className={textLink}>
                Edit
              </Link>
              {listing.status === 'available' && !listing.is_hidden && (
                <Button
                  variant="secondary"
                  disabled={busyId === listing.id}
                  onClick={() => handleMarkSold(listing)}
                  aria-label={`Mark ${listing.title} as sold`}
                >
                  Mark sold
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default MyListings
