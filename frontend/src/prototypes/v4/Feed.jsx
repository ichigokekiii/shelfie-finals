import { useState } from 'react'
import { sampleCategories, sampleListings } from '../sampleData'
import FilterPanel from './FilterPanel'
import Header from './Header'
import Icon from './Icon'
import ListingCard from './ListingCard'
import pageWidth from '../../components/pageWidth'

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
      className="pb-16 selection:bg-brand selection:text-white"
    >
      <Header>
        {/* Search and Filters share one underline, so they read as one tool. */}
        <div className="flex w-full items-center border-b border-stone-400 focus-within:border-brand md:max-w-xl">
          <label className="block min-w-0 flex-1">
            <span className="sr-only">Search listings</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search listings"
              className="min-h-11 w-full bg-transparent py-2 font-serif text-xl caret-brand placeholder:text-stone-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
            />
          </label>
          {/* On phones only the icon shows, so aria-label gives the button its name. */}
          <button
            type="button"
            aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
            aria-expanded={isPanelOpen}
            aria-controls="v4-filters"
            onClick={() => setIsPanelOpen(!isPanelOpen)}
            className="relative flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-t-lg font-serif text-lg hover:bg-stone-200/70 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-expanded:bg-stone-200/70 md:px-3"
          >
            <Icon name="sliders" className="size-5" />
            <span className="hidden md:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center rounded-full bg-brand font-sans text-xs font-semibold text-white md:static">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </Header>

      <h2 className="sr-only">Home feed</h2>

      <div className="border-b border-stone-200">
        <div className={pageWidth}>
          <div className="relative">
            {/* The row scrolls inside itself on narrow screens, so the page never gets wider. */}
            <div
              role="group"
              aria-label="Category"
              className="-mx-1 flex gap-4 overflow-x-auto pt-2 pr-10 sm:gap-7 md:pr-0"
            >
              {categoryTabs.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={category.slug === categorySlug}
                  onClick={() => setCategorySlug(category.slug)}
                  className="min-h-12 min-w-11 shrink-0 border-b-4 border-transparent px-1 text-left font-serif text-lg text-stone-600 hover:text-stone-900 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:text-stone-900 sm:text-xl"
                >
                  {category.name}
                </button>
              ))}
            </div>
            {/* Below tablet width the tabs overflow, and the fade hints that there are more. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-paper to-transparent md:hidden"
            />
          </div>
        </div>
      </div>

      <div className={pageWidth}>
        {isPanelOpen && (
          <FilterPanel id="v4-filters" filters={filters} onChange={setFilters} onClear={clearFilters} />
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
          // CSS columns give the masonry look: cards stack down each column.
          <ul className="mt-4 columns-2 gap-4 sm:mt-6 sm:gap-6 md:columns-3 lg:columns-4 xl:columns-6">
            {listings.map((listing) => (
              <li key={listing.id} className="mb-4 break-inside-avoid sm:mb-6">
                <ListingCard
                  listing={listing}
                  isSaved={savedIds.includes(listing.id)}
                  onToggleSave={toggleSave}
                />
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          aria-pressed={showEmpty}
          onClick={() => setShowEmpty(!showEmpty)}
          className="mt-8 min-h-11 rounded border border-dashed border-stone-500 px-4 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Prototype: preview empty state
        </button>
      </div>
    </section>
  )
}

export default Feed
