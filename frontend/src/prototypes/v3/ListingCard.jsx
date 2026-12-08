import { useState } from 'react'
import formatPeso from '../../lib/formatPeso'
import Icon from './Icon'

const conditionNames = { new: 'New', like_new: 'Like new', good: 'Good', fair: 'Fair' }

function ListingCard({ listing, isSaved, onToggleSave }) {
  const [photoFailed, setPhotoFailed] = useState(false)
  const isSold = listing.status === 'sold'

  return (
    <article className="relative mb-2 break-inside-avoid overflow-hidden rounded-lg border border-stone-200 bg-white hover:border-stone-500 has-[a:focus-visible]:outline-3 has-[a:focus-visible]:outline-brand sm:mb-3">
      <div className="relative bg-stone-200">
        {photoFailed ? (
          <p className="flex min-h-32 items-center justify-center p-3 pt-12 text-center text-xs text-stone-700">
            Photo unavailable: {listing.title}
          </p>
        ) : (
          <img
            src={listing.images[0].url}
            alt={listing.title}
            onError={() => setPhotoFailed(true)}
            className="block min-h-24 w-full"
          />
        )}
        {isSold && (
          <span className="absolute bottom-1.5 left-1.5 rounded bg-stone-900 px-1.5 py-0.5 text-xs font-bold text-white">
            Sold
          </span>
        )}
      </div>

      <div className="px-2 py-1.5">
        <p className="text-base font-bold tabular-nums wrap-anywhere">
          {formatPeso(listing.price_centavos)}
        </p>
        <h2 className="text-sm">
          {/* The ::after layer stretches this link so the whole card can be tapped. */}
          <a
            href={`#listing-${listing.id}`}
            className="line-clamp-2 wrap-anywhere outline-none after:absolute after:inset-0"
          >
            {listing.title}
          </a>
        </h2>
        <p className="truncate text-xs text-stone-600">
          {conditionNames[listing.condition]}
          {listing.seller.location && ` · ${listing.seller.location}`}
        </p>
      </div>

      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={`Save ${listing.title}`}
        onClick={() => onToggleSave(listing.id)}
        className="absolute top-1.5 right-1.5 z-10 flex size-10 items-center justify-center rounded-md bg-white text-stone-900 shadow-md focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-pressed:bg-brand aria-pressed:text-white"
      >
        <Icon name="bookmark" filled={isSaved} />
      </button>
    </article>
  )
}

export default ListingCard
