import { useState } from 'react'
import { sampleCategories, sampleListings } from '../sampleData'
import FilterPanel from './FilterPanel'
import Header from './Header'
import ListingCard from './ListingCard'

const categoryTabs = [{ id: 0, name: 'All', slug: 'all' }, ...sampleCategories]

// The prices are typed in pesos. An empty string means "no limit".
const noFilters = { condition: '', minPrice: '', maxPrice: '', sort: 'newest' }

function matchesFilters(listing, { condition, minPrice, maxPrice }) {
  if (condition && listing.condition !== condition) return false
  if (minPrice !== '' && listing.price_centavos < Number(minPrice) * 100) return false
  if (maxPrice !== '' && listing.price_centavos > Number(maxPrice) * 100) return false
  return true
}

function compareListings(first, second, sort) {
  if (sort === 'cheapest') return first.price_centavos - second.price_centavos
  if (sort === 'priciest') return second.price_centavos - first.price_centavos
  return second.created_at.localeCompare(first.created_at)
}

function Feed() {
  const [search, setSearch] = useState('')
  const [categorySlug, setCategorySlug] = useState('all')
  const [filters, setFilters] = useState(noFilters)
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const [showEmpty, setShowEmpty] = useState(false)
  const [savedIds, setSavedIds] = useState(
    sampleListings.filter((listing) => listing.is_saved).map((listing) => listing.id),
  )

  const matches = sampleListings
    .filter((listing) => categorySlug === 'all' || listing.category.slug === categorySlug)
    .filter((listing) => listing.title.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((listing) => matchesFilters(listing, filters))
    .sort((first, second) => compareListings(first, second, filters.sort))
  const listings = showEmpty ? [] : matches
  const [leadListing, ...otherListings] = listings
  // The two price boxes count as one "price range" filter.
  const activeFilterCount = [
    filters.condition !== '',
    filters.minPrice !== '' || filters.maxPrice !== '',
    filters.sort !== 'newest',
  ].filter(Boolean).length

  function toggleSave(id) {
    if (savedIds.includes(id)) {
      setSavedIds(savedIds.filter((savedId) => savedId !== id))
      return
    }
    setSavedIds([...savedIds, id])
  }

  function clearFilters() {
    setSearch('')
    setCategorySlug('all')
    setFilters(noFilters)
    setShowEmpty(false)
  }

  return (
    <section
      aria-label="Home feed"
      className="mx-auto max-w-7xl px-5 pb-24 selection:bg-brand selection:text-white sm:px-10"
    >
      <Header>
        <label className="block w-full md:ml-auto md:max-w-80">
          <span className="sr-only">Search listings</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search listings"
            className="min-h-11 w-full border-b border-stone-400 bg-transparent py-2 font-serif text-xl caret-brand placeholder:text-stone-600 focus-visible:border-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
          />
        </label>
      </Header>

      <h2 className="mt-5 font-serif text-3xl leading-none tracking-tight text-balance sm:text-4xl lg:text-5xl">
        Fresh off the shelf
      </h2>

      <div className="mt-3 flex items-center gap-4 border-b border-stone-300">
        {/* min-w-0 lets this row shrink, so it scrolls inside itself instead of widening the page. */}
        <div className="relative min-w-0 flex-1">
          <div
            role="group"
            aria-label="Category"
            className="flex gap-6 overflow-x-auto pt-1 pr-10 pl-1 sm:gap-9"
          >
            {categoryTabs.map((category) => (
              <button
                key={category.id}
                type="button"
                aria-pressed={category.slug === categorySlug}
                onClick={() => setCategorySlug(category.slug)}
                className="min-h-12 min-w-11 shrink-0 border-b-4 border-transparent font-serif text-lg text-stone-600 hover:text-stone-900 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:text-stone-900 sm:text-xl"
              >
                {category.name}
              </button>
            ))}
          </div>
          {/* The fade hints that more categories are off to the right. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-paper to-transparent lg:hidden"
          />
        </div>
        <button
          type="button"
          aria-expanded={isPanelOpen}
          aria-controls="v2-filters"
          onClick={() => setIsPanelOpen(!isPanelOpen)}
          className="my-1 min-h-11 shrink-0 rounded-full border border-stone-900 px-4 font-semibold tabular-nums hover:border-brand hover:text-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand aria-expanded:bg-stone-900 aria-expanded:text-white sm:px-5"
        >
          Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </button>
      </div>

      {isPanelOpen && (
        <FilterPanel id="v2-filters" filters={filters} onChange={setFilters} onClear={clearFilters} />
      )}

      <p role="status" className="sr-only">
        {listings.length} listings shown
      </p>

      {listings.length === 0 ? (
        <div className="py-16 text-center sm:py-24">
          <p className="font-serif text-4xl tracking-tight text-balance sm:text-5xl">
            Nothing on this shelf yet
          </p>
          <p className="mt-4 text-lg text-stone-600">Try another word, category or filter.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-8 rounded-full bg-brand px-8 py-4 text-lg font-semibold text-white hover:bg-stone-900 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6">
            <ListingCard
              listing={leadListing}
              isLead
              isSaved={savedIds.includes(leadListing.id)}
              onToggleSave={toggleSave}
            />
          </div>

          {/* CSS columns give the masonry look: cards stack down each column. */}
          <ul className="mt-8 columns-2 gap-4 sm:columns-3 sm:gap-6 lg:columns-4 lg:gap-8">
            {otherListings.map((listing) => (
              <li key={listing.id} className="mb-8 break-inside-avoid p-1 sm:mb-10">
                <ListingCard
                  listing={listing}
                  isSaved={savedIds.includes(listing.id)}
                  onToggleSave={toggleSave}
                />
              </li>
            ))}
          </ul>
        </>
      )}

      <button
        type="button"
        aria-pressed={showEmpty}
        onClick={() => setShowEmpty(!showEmpty)}
        className="mt-8 min-h-11 rounded border border-dashed border-stone-500 px-4 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Prototype: preview empty state
      </button>
    </section>
  )
}

export default Feed
