import { Link } from 'react-router'
import formatPeso from '../../lib/formatPeso'
import { textLink } from '../linkStyles'

// Who you are talking to, and the item you are talking about.
function ThreadHeader({ conversation }) {
  const { listing, other_user: otherUser } = conversation

  return (
    <header className="border-b border-line pb-4">
      {/* Phones show one screen at a time, so they need a way back to the list. */}
      <Link to="/messages" className={`${textLink} md:hidden`}>Back to messages</Link>
      <h1 className="font-serif text-3xl tracking-tight wrap-anywhere">{otherUser.name}</h1>
      <div className="mt-3 flex items-center gap-4">
        {listing.image_url ? (
          <img src={listing.image_url} alt={listing.title} className="size-16 shrink-0 overflow-hidden rounded-lg bg-line object-cover text-xs" />
        ) : (
          <span aria-hidden="true" className="size-16 shrink-0 rounded-lg bg-line" />
        )}
        <div className="min-w-0">
          <p className="truncate">{listing.title}</p>
          <p className="font-semibold tabular-nums">
            {formatPeso(listing.price_centavos)}
            {listing.status === 'sold' && <span className="ml-2 rounded-md bg-ink px-2 py-1 text-xs text-white">Sold</span>}
          </p>
          <Link to={`/listings/${listing.id}`} className={textLink}>View listing</Link>
        </div>
      </div>
    </header>
  )
}

export default ThreadHeader
