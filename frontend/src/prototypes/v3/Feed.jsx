import { useState } from 'react'
import { sampleCategories, sampleListings } from '../sampleData'
import FilterSelect from './FilterSelect'
import Icon from './Icon'
import ListingCard from './ListingCard'

const conditionOptions = [
  { value: '', label: 'Any' },
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
]

// Price values are in centavos, like the listings.
const priceOptions = [
  { value: '', label: 'Any' },
  { value: '50000', label: 'Up to ₱500' },
  { value: '100000', label: 'Up to ₱1,000' },
  { value: '200000', label: 'Up to ₱2,000' },
]

const sortOptions = [
  { value: 'newest', label: 'Newest' },
  { value: 'cheapest', label: 'Lowest price' },
  { value: 'priciest', label: 'Highest price' },
]

const categoryChoices = [{ id: 0, name: 'All', slug: '' }, ...sampleCategories]

const focusRing = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

function countInCategory(slug) {
  if (!slug) return sampleListings.length
  return sampleListings.filter((listing) => listing.category.slug === slug).length
}

function compareListings(first, second, sort) {
  if (sort === 'cheapest') return first.price_centavos - second.price_centavos
  if (sort === 'priciest') return second.price_centavos - first.price_centavos
  return second.created_at.localeCompare(first.created_at)
}

function Feed() {
  const [search, setSearch] = useState('')
  const [categorySlug, setCategorySlug] = useState('')
  const [condition, setCondition] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('newest')
  const [savedOnly, setSavedOnly] = useState(false)
  const [previewEmpty, setPreviewEmpty] = useState(false)
  const [savedIds, setSavedIds] = useState(
    sampleListings.filter((listing) => listing.is_saved).map((listing) => listing.id),
  )

  const matches = sampleListings
    .filter((listing) => listing.title.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((listing) => !categorySlug || listing.category.slug === categorySlug)
    .filter((listing) => !condition || listing.condition === condition)
    .filter((listing) => !maxPrice || listing.price_centavos <= Number(maxPrice))
    .filter((listing) => !savedOnly || savedIds.includes(listing.id))
    .sort((first, second) => compareListings(first, second, sort))
  const shownListings = previewEmpty ? [] : matches

  function toggleSave(id) {
    if (savedIds.includes(id)) {
      setSavedIds(savedIds.filter((savedId) => savedId !== id))
      return
    }
    setSavedIds([...savedIds, id])
  }

  function clearFilters() {
    setSearch('')
    setCategorySlug('')
    setCondition('')
    setMaxPrice('')
    setSavedOnly(false)
    setPreviewEmpty(false)
  }

  return (
    <section aria-label="Feed" className="min-h-screen bg-paper selection:bg-brand selection:text-white">
      {/* Stays on screen while scrolling, from tablet width up. Phones keep the space for photos. */}
      <header className="z-20 border-b border-stone-300 bg-paper md:sticky md:top-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2 sm:px-4">
          <p className="text-xl font-extrabold tracking-tight">Shelfie</p>
          <label className="order-last flex h-10 w-full items-center gap-2 rounded-md border border-stone-400 bg-white px-3 focus-within:outline-2 focus-within:outline-brand md:order-none md:w-auto md:flex-1">
            <Icon name="search" />
            <span className="sr-only">Search listings</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search listings"
              className="w-full min-w-0 bg-transparent text-base caret-brand outline-none placeholder:text-stone-600"
            />
          </label>
          <div className="ml-auto flex gap-1">
            <button type="button" className={`flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold hover:bg-stone-200 ${focusRing}`}>
              <Icon name="message" />
              Messages
            </button>
            <button type="button" className={`flex h-10 items-center gap-1.5 rounded-md px-2 text-sm font-semibold hover:bg-stone-200 ${focusRing}`}>
              <Icon name="account" />
              Account
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-stone-200 px-3 py-2 sm:px-4 xl:flex-row xl:items-center xl:justify-between">
          <div role="group" aria-label="Category" className="flex flex-wrap gap-1.5">
            {categoryChoices.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={category.slug === categorySlug}
                onClick={() => setCategorySlug(category.slug)}
                className={`h-9 rounded-md border border-stone-300 bg-white px-2.5 text-sm font-semibold hover:border-stone-600 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white ${focusRing}`}
              >
                {category.name}{' '}
                <span className="font-normal tabular-nums">{countInCategory(category.slug)}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:flex">
            <FilterSelect label="Condition" value={condition} options={conditionOptions} onChange={setCondition} />
            <FilterSelect label="Price" value={maxPrice} options={priceOptions} onChange={setMaxPrice} />
            <FilterSelect label="Sort" value={sort} options={sortOptions} onChange={setSort} />
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly(!savedOnly)}
              className={`col-span-3 flex h-9 items-center justify-center gap-1 self-center rounded-md border border-stone-300 bg-white px-2.5 text-sm font-semibold aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white sm:col-span-1 ${focusRing}`}
            >
              <Icon name="bookmark" filled={savedOnly} />
              Saved only
            </button>
          </div>
        </div>
      </header>

      <div className="px-2 py-2 sm:px-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm tabular-nums">
            <strong>{shownListings.length}</strong> of {sampleListings.length} listings
          </p>
          <button
            type="button"
            aria-pressed={previewEmpty}
            onClick={() => setPreviewEmpty(!previewEmpty)}
            className={`rounded-md border border-dashed border-stone-500 px-2 py-1 text-xs aria-pressed:bg-stone-900 aria-pressed:text-white ${focusRing}`}
          >
            Preview empty state
          </button>
        </div>

        {shownListings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-stone-400 px-4 py-12 text-center">
            <h2 className="text-lg font-bold">No listings match</h2>
            <p className="mt-1 text-sm text-stone-700">
              Try another search word, or remove the filters to see everything.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className={`mt-4 h-10 rounded-md bg-brand px-4 text-sm font-bold text-white ${focusRing}`}
            >
              Clear filters
            </button>
          </div>
        ) : (
          // CSS columns make the masonry layout: each card keeps its photo's own height.
          <div className="columns-2 gap-2 sm:columns-3 sm:gap-3 md:columns-4 lg:columns-5 xl:columns-6">
            {shownListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isSaved={savedIds.includes(listing.id)}
                onToggleSave={toggleSave}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Feed
