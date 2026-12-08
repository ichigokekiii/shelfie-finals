import formatPeso from '../../lib/formatPeso'

// "isLead" draws the large first story; every other listing is a masonry card.
function ListingCard({ listing, isLead, isSaved, onToggleSave }) {
  const { seller } = listing
  const sellerLine = seller.location ? `${seller.name}, ${seller.location}` : seller.name

  return (
    <article className="relative">
      <a
        href={`#listing-${listing.id}`}
        className={`block focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand ${
          isLead ? 'lg:grid lg:grid-cols-5 lg:items-end lg:gap-12' : ''
        }`}
      >
        {/* min-h and the background keep the space readable if the photo fails to load. */}
        <img
          src={listing.images[0].url}
          alt={listing.title}
          className={`w-full bg-stone-200 text-sm ${
            isLead ? 'aspect-4/5 object-cover sm:aspect-3/2 lg:col-span-3' : 'min-h-40'
          }`}
        />
        <div className={`min-w-0 wrap-anywhere ${isLead ? 'mt-5 lg:col-span-2 lg:mt-0' : 'mt-3'}`}>
          <h3
            className={`font-serif text-balance ${
              isLead
                ? 'text-4xl leading-tight tracking-tight sm:text-5xl lg:text-6xl'
                : 'line-clamp-2 text-lg leading-snug sm:text-2xl'
            }`}
          >
            {listing.title}
          </h3>
          {isLead && (
            <p className="mt-4 max-w-prose text-lg text-stone-600">{listing.description}</p>
          )}
          <p
            className={`font-semibold tabular-nums ${isLead ? 'mt-6 text-3xl' : 'mt-1 text-base sm:text-lg'}`}
          >
            {formatPeso(listing.price_centavos)}
          </p>
          <p className="mt-1 text-sm text-stone-600">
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
        className="absolute top-2 left-2 min-h-11 rounded-full bg-paper px-4 text-sm font-semibold text-stone-900 shadow-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-stone-900 focus-visible:ring-6 focus-visible:ring-white aria-pressed:bg-brand aria-pressed:text-white sm:top-3 sm:left-3"
      >
        {isSaved ? 'Saved' : 'Save'}
      </button>
    </article>
  )
}

export default ListingCard
