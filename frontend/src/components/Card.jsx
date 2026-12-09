import { Link } from 'react-router'
import formatPeso from '../lib/formatPeso'

// One listing tile: a photo, its title and price, and an optional save button.
function Card({ listing, isSaved, onToggleSave }) {
  return (
    <article className="relative">
      <Link
        to={`/listings/${listing.id}`}
        className="block rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        <div className="relative">
          {listing.images[0]?.url ? (
            // min-h and the background keep the space readable if the photo fails to load.
            <img
              src={listing.images[0].url}
              alt={listing.title}
              loading="lazy"
              className="block min-h-40 w-full rounded-xl bg-line text-sm"
            />
          ) : (
            // role="img" and aria-label give the empty block the same name a photo would have.
            <div
              role="img"
              aria-label={listing.title}
              className="flex min-h-40 items-center justify-center rounded-xl bg-line p-3 text-center text-sm text-muted wrap-anywhere"
            >
              {listing.title}
            </div>
          )}
          {listing.status === 'sold' && (
            <span className="absolute bottom-2 left-2 rounded-md bg-ink px-2 py-1 text-xs font-semibold text-white">
              Sold
            </span>
          )}
        </div>
        <h3 className="mt-2 truncate font-serif text-lg leading-snug">{listing.title}</h3>
        <p className="font-semibold leading-snug tabular-nums">{formatPeso(listing.price_centavos)}</p>
      </Link>

      {/* The button sits beside the link, not inside it, so each can be focused on its own.
          It is 44px to tap, and the circle you see inside it is 36px. */}
      {onToggleSave && (
        <button
          type="button"
          aria-pressed={Boolean(isSaved)}
          aria-label={`Save ${listing.title}`}
          onClick={() => onToggleSave(listing.id)}
          className="group absolute top-1 right-1 flex size-11 items-center justify-center rounded-full focus-visible:outline-hidden"
        >
          {/* "group-focus-visible" styles the circle when the button around it has keyboard focus. */}
          <span className="flex size-9 items-center justify-center rounded-full bg-paper shadow-md group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink group-focus-visible:ring-6 group-focus-visible:ring-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className={`size-5 stroke-2 ${isSaved ? 'fill-brand stroke-brand' : 'fill-none stroke-ink'}`}
            >
              <path strokeLinejoin="round" d="M6 4h12v16l-6-4-6 4Z" />
            </svg>
          </span>
        </button>
      )}
    </article>
  )
}

export default Card
