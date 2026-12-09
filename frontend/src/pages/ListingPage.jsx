import { Link, useParams } from 'react-router'
import AppLayout from '../components/AppLayout'
import Avatar from '../components/Avatar'
import { conditionLabels } from '../components/conditions'
import ListingActions from '../components/discovery/ListingActions'
import ListingPhoto from '../components/discovery/ListingPhoto'
import { textLink } from '../components/linkStyles'
import formatPeso from '../lib/formatPeso'
import { sampleListings } from '../sample/listings'
import NotFoundPage from './NotFoundPage'

const statusLabels = { available: 'Available', sold: 'Sold', hidden: 'Hidden' }
const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'long' })

// A missing or broken date would make format() throw, so show nothing instead.
function formatListedDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : `Listed ${dateFormat.format(date)} · `
}

export default function ListingPage() {
  // The ":id" part of the address, always as text.
  const { id } = useParams()
  const listing = sampleListings.find((item) => String(item.id) === id)

  // Hidden listings are not public. Only their owner can still open them.
  if (!listing || (listing.status === 'hidden' && !listing.is_owner)) return <NotFoundPage />

  const { seller } = listing

  return (
    <AppLayout>
      <Link to="/browse" className={`${textLink} -mt-6 mb-4`}>Back to browse</Link>

      {/* "key" starts these parts fresh when the address changes to another listing. */}
      <article key={listing.id} className="grid items-start gap-8 md:grid-cols-[3fr_2fr] lg:gap-14">
        <ListingPhoto url={listing.images[0]?.url} title={listing.title} />

        <div className="min-w-0">
          {listing.status === 'sold' && (
            <p className="mb-4 rounded-xl bg-ink px-4 py-3 font-semibold text-white">Sold. This item is no longer available.</p>
          )}
          <h1 className="font-serif text-4xl tracking-tight text-balance wrap-anywhere lg:text-5xl">{listing.title}</h1>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{formatPeso(listing.price_centavos)}</p>
          <p className="mt-3 text-lg">
            Condition: {conditionLabels[listing.condition]} · {listing.category.name}
          </p>
          <p className="mt-5 max-w-prose whitespace-pre-line text-muted wrap-anywhere">{listing.description}</p>

          <div className="mt-6 flex items-center gap-4 border-y border-line py-4">
            <Avatar person={seller} className="size-12 text-xl" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-xl">{seller.name}</p>
              {seller.location && <p className="truncate text-muted">{seller.location}</p>}
            </div>
            <Link to={`/users/${seller.id}`} className={textLink}>View profile</Link>
          </div>

          <div className="mt-6">
            <ListingActions listing={listing} />
          </div>
          <p className="mt-6 text-sm text-muted">
            {formatListedDate(listing.created_at)}<span>{statusLabels[listing.status]}</span>
          </p>
        </div>
      </article>
    </AppLayout>
  )
}
