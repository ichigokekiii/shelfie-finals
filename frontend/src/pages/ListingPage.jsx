import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getListing } from '../api/listings'
import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'
import Avatar from '../components/Avatar'
import { conditionLabels } from '../components/conditions'
import ListingActions from '../components/discovery/ListingActions'
import ListingPhoto from '../components/discovery/ListingPhoto'
import ErrorMessage from '../components/ErrorMessage'
import { textLink } from '../components/linkStyles'
import Spinner from '../components/Spinner'
import formatPeso from '../lib/formatPeso'
import NotFoundPage from './NotFoundPage'

const statusLabels = { available: 'Available', sold: 'Sold' }
const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'long' })

// A missing or broken date would make format() throw, so show nothing instead.
function formatListedDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : `Listed ${dateFormat.format(date)} · `
}

export default function ListingPage() {
  // The ":id" part of the address, always as text.
  const { id } = useParams()
  const { user } = useAuth()
  // The answer for one listing: { id, listing } or { id, status } when it failed. Matching the id
  // means an old answer is never shown for a new address.
  const [result, setResult] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  // The server decides who may see the listing and fills in is_owner and is_saved for the
  // signed-in person, so the request is sent again when the person changes.
  useEffect(() => {
    let isStale = false
    getListing(id)
      .then((listing) => {
        if (!isStale) setResult({ id, listing })
      })
      .catch((error) => {
        // status 0 means the request never got an answer.
        if (!isStale) setResult({ id, status: error.response?.status ?? 0 })
      })
    return () => {
      isStale = true
    }
  }, [id, user?.id, reloadCount])

  if (result === null || result.id !== id) {
    return <AppLayout><Spinner label="Loading listing" /></AppLayout>
  }

  // The API answers 404 for a missing, hidden, sold or deleted listing, or a blocked seller.
  if (result.status === 404) return <NotFoundPage />

  if (!result.listing) {
    return (
      <AppLayout>
        <ErrorMessage
          message="Could not load this listing."
          onRetry={() => {
            setResult(null)
            setReloadCount(reloadCount + 1)
          }}
        />
      </AppLayout>
    )
  }

  const { listing } = result
  const { seller } = listing

  return (
    <AppLayout>
      <Link to="/browse" className={`${textLink} -mt-6 mb-4`}>Back to browse</Link>

      {/* "key" starts these parts fresh when the address changes to another listing. */}
      <article key={listing.id} className="grid items-start gap-8 md:grid-cols-[3fr_2fr] lg:gap-14">
        <ListingPhoto url={listing.images[0]?.url} title={listing.title} />

        <div className="min-w-0">
          {listing.is_hidden && (
            <p className="mb-4 rounded-xl bg-ink px-4 py-3 font-semibold text-white">
              This listing is hidden by an admin and is not visible to the public.
            </p>
          )}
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
            {formatListedDate(listing.created_at)}<span>{listing.is_hidden ? 'Hidden' : statusLabels[listing.status]}</span>
          </p>
        </div>
      </article>
    </AppLayout>
  )
}
