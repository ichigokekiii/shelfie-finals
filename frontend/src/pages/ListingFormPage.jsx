import { Link, useNavigate, useParams } from 'react-router'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'
import { textLink } from '../components/linkStyles'
import ListingForm from '../components/selling/ListingForm'
import { sampleListings } from '../sample/listings'
import NotFoundPage from './NotFoundPage'

// Used by /listings/new (no id) and /listings/:id/edit.
export default function ListingFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const listing = sampleListings.find((item) => String(item.id) === id)

  if (id && !listing) {
    return <NotFoundPage />
  }

  if (listing && !listing.is_owner) {
    return (
      <AppLayout>
        <EmptyState
          headingLevel="h1"
          title="This is not your listing"
          message="Only the seller can edit it."
          action={
            <Link to={`/listings/${listing.id}`} className={textLink}>
              View the listing
            </Link>
          }
        />
      </AppLayout>
    )
  }

  // The key makes React start a fresh form when the address changes to another listing.
  return (
    <AppLayout>
      <ListingForm
        key={id ?? 'new'}
        listing={listing}
        onSaved={(saved) => navigate(`/listings/${saved.id}`)}
        onDeleted={() => navigate('/me/listings')}
      />
    </AppLayout>
  )
}
