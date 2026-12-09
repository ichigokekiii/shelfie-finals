import { Link } from 'react-router'
import Card from '../Card'
import EmptyState from '../EmptyState'
import { primaryLink } from '../linkStyles'

function SavedListings({ listings }) {
  if (listings.length === 0) {
    return (
      <EmptyState
        title="Nothing saved yet"
        message="Items you bookmark show up here."
        action={<Link to="/browse" className={primaryLink}>Browse listings</Link>}
      />
    )
  }

  return (
    <section aria-labelledby="saved-heading">
      <h2 id="saved-heading" className="sr-only">Saved items</h2>
      <ul className="grid grid-cols-2 items-start gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {listings.map((listing) => (
          <li key={listing.id}>
            <Card listing={listing} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export default SavedListings
