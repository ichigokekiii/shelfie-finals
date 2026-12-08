import formatPeso from '../../lib/formatPeso'

// One tile in the masonry grid: the photo, its caption and a save button.
function ListingCard({ listing, isSaved, onToggleSave }) {
  return (
    // break-inside-avoid stops a card from being split across two columns.
    <li className="relative mb-4 break-inside-avoid">
      <button
        type="button"
        className="group block w-full rounded-2xl text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="relative block overflow-hidden rounded-2xl bg-stone-200">
          {/* The minimum height keeps room for the alt text if the photo fails to load. */}
          <img
            src={listing.images[0].url}
            alt={`Photo of ${listing.title}`}
            loading="lazy"
            className="block min-h-40 w-full object-cover text-sm text-stone-700 group-hover:brightness-90"
          />
          {listing.status === 'sold' && (
            <span className="absolute bottom-2 left-2 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white">
              Sold
            </span>
          )}
        </span>

        <span className="mt-2 block px-1 text-sm">
          <span className="line-clamp-2 wrap-anywhere">{listing.title}</span>
          <span className="block font-semibold wrap-anywhere tabular-nums">{formatPeso(listing.price_centavos)}</span>
        </span>
      </button>

      {/* A sibling of the card button, because a button cannot sit inside another button. */}
      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={`Save ${listing.title}`}
        onClick={() => onToggleSave(listing.id)}
        className="absolute top-2 right-2 min-h-10 rounded-full bg-brand px-4 text-sm font-semibold text-white shadow-md hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:ring-6 focus-visible:ring-stone-900 aria-pressed:bg-stone-900"
      >
        {isSaved ? 'Saved' : 'Save'}
      </button>
    </li>
  )
}

export default ListingCard
