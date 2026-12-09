import { Link } from 'react-router'
import Button from '../Button'
import Card from '../Card'
import EmptyState from '../EmptyState'
import { primaryLink, textLink } from '../linkStyles'

function MyListings({ listings }) {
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p id="mark-sold-note" className="text-sm text-muted">Marking an item as sold is not available yet.</p>
        <Link to="/sell" className={primaryLink}>Sell an item</Link>
      </div>

      <ul className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Card listing={listing} />
            <div className="flex flex-wrap items-center gap-x-6">
              <Link to={`/listings/${listing.id}/edit`} aria-label={`Edit ${listing.title}`} className={textLink}>
                Edit
              </Link>
              {listing.status === 'available' && (
                <Button variant="secondary" disabled aria-label={`Mark ${listing.title} as sold`} aria-describedby="mark-sold-note">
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
