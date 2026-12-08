import { Link, useParams } from 'react-router'
import AppLayout from '../components/AppLayout'
import ListingGrid from '../components/discovery/ListingGrid'
import SellerAvatar from '../components/discovery/SellerAvatar'
import { primaryLink } from '../components/discovery/styles'
import EmptyState from '../components/EmptyState'
import { sampleListings, sampleSellers } from '../sample/listings'
import NotFoundPage from './NotFoundPage'

export default function SellerPage() {
  const { id } = useParams()
  const seller = sampleSellers.find((item) => String(item.id) === id)

  if (!seller) return <NotFoundPage />

  // A public profile shows available items only.
  const listings = sampleListings.filter(
    (listing) => listing.seller.id === seller.id && listing.status === 'available',
  )

  return (
    <AppLayout>
      <div className="flex items-center gap-4 border-b border-line pb-8">
        <SellerAvatar seller={seller} className="size-16 text-2xl sm:size-24 sm:text-4xl" />
        <div className="min-w-0">
          <h1 className="font-serif text-4xl tracking-tight wrap-anywhere sm:text-5xl">{seller.name}</h1>
          {seller.location && <p className="mt-1 text-lg text-muted">{seller.location}</p>}
        </div>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          title="Nothing for sale right now"
          message={`${seller.name} has no available items.`}
          action={<Link to="/browse" className={primaryLink}>Browse other items</Link>}
        />
      ) : (
        <>
          <h2 className="mt-8 mb-4 font-serif text-2xl">For sale ({listings.length})</h2>
          {/* "key" gives each seller a fresh grid. */}
          <ListingGrid key={seller.id} listings={listings} />
        </>
      )}
    </AppLayout>
  )
}
