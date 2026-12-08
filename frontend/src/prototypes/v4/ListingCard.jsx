import formatPeso from '../../lib/formatPeso'

// One tile in the masonry grid: an unframed photo, its caption and a save button.
function ListingCard({ listing, isSaved, onToggleSave }) {
  const { seller } = listing
  const sellerLine = seller.location ? `${seller.name}, ${seller.location}` : seller.name

  return (
    <article className="relative">
      <a
        href={`#listing-${listing.id}`}
        className="block focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
      >
        {/* min-h and the background keep the space readable if the photo fails to load. */}
        <img
          src={listing.images[0].url}
          alt={listing.title}
          loading="lazy"
          className="block min-h-40 w-full bg-stone-200 text-sm"
        />
        <div className="mt-2 flex min-w-0 flex-col gap-1 wrap-anywhere">
          <h3 className="line-clamp-2 font-serif text-lg leading-snug">{listing.title}</h3>
          <p className="font-semibold tabular-nums">{formatPeso(listing.price_centavos)}</p>
          <p className="text-sm text-stone-600">
            {listing.status === 'sold' && <span className="font-bold text-stone-900">Sold. </span>}
            {sellerLine}
          </p>
        </div>
      </a>

      {/* The button sits beside the link, not inside it, so each can be focused on its own. */}
      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={`Save ${listing.title}`}
        onClick={() => onToggleSave(listing.id)}
        className="absolute top-2 right-2 min-h-11 rounded-full bg-paper px-4 text-sm font-semibold text-stone-900 shadow-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-stone-900 focus-visible:ring-6 focus-visible:ring-white aria-pressed:bg-brand aria-pressed:text-white"
      >
        {isSaved ? 'Saved' : 'Save'}
      </button>
    </article>
  )
}

export default ListingCard
