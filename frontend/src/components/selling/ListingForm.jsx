import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../Button'
import emptyListingValues from './emptyListingValues'
import { textLink } from '../linkStyles'
import ListingFields from './ListingFields'
import PhotoField from './PhotoField'

function valuesFrom(listing) {
  return {
    title: listing.title,
    description: listing.description,
    category_id: String(listing.category.id),
    condition: listing.condition,
    price_pesos: String(listing.price_centavos / 100),
  }
}

// One form for both cases: no "listing" means a new item.
function ListingForm({ listing }) {
  const [values, setValues] = useState(listing ? valuesFrom(listing) : emptyListingValues)

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">
        {listing ? 'Edit listing' : 'Add an item'}
      </h1>

      <form
        onSubmit={(event) => event.preventDefault()}
        noValidate
        className="mt-6 grid gap-8 md:grid-cols-2 md:items-start"
      >
        <PhotoField currentUrl={listing?.images[0]?.url} />

        <div>
          <ListingFields values={values} onChange={setValues} />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <Link to={listing ? `/listings/${listing.id}` : '/sell'} className={textLink}>
              Cancel
            </Link>
            <Button type="submit" disabled aria-describedby="save-note">
              {listing ? 'Save changes' : 'Publish'}
            </Button>
          </div>
          <p id="save-note" className="mt-3 text-right text-sm text-muted">
            {listing ? 'Saving changes is not connected yet.' : 'Publishing is not connected yet.'}
          </p>
        </div>
      </form>
    </div>
  )
}

export default ListingForm
