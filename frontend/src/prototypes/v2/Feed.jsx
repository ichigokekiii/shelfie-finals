import { useState } from 'react'
import { sampleCategories, sampleListings } from '../sampleData'
import Header from './Header'
import ListingCard from './ListingCard'

const categoryTabs = [{ id: 0, name: 'All', slug: 'all' }, ...sampleCategories]

function Feed() {
  const [search, setSearch] = useState('')
  const [categorySlug, setCategorySlug] = useState('all')
  const [showEmpty, setShowEmpty] = useState(false)
  const [savedIds, setSavedIds] = useState(
    sampleListings.filter((listing) => listing.is_saved).map((listing) => listing.id),
  )

  const matches = sampleListings.filter((listing) => {
    const inCategory = categorySlug === 'all' || listing.category.slug === categorySlug
    return inCategory && listing.title.toLowerCase().includes(search.trim().toLowerCase())
  })
  const listings = showEmpty ? [] : matches
  const [leadListing, ...otherListings] = listings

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
    setShowEmpty(false)
  }

  return (
    <section
      aria-label="Home feed"
      className="mx-auto max-w-6xl px-5 pb-24 selection:bg-brand selection:text-white sm:px-10"
    >
      <Header>
        <label className="w-full sm:w-80">
          <span className="sr-only">Search listings</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search listings"
            className="w-full border-b border-stone-400 bg-transparent py-2 font-serif text-xl caret-brand placeholder:text-stone-600 focus-visible:border-brand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
          />
        </label>
      </Header>

      <h2 className="mt-12 max-w-3xl font-serif text-5xl leading-none tracking-tight text-balance sm:mt-20 sm:text-7xl">
        Fresh off the shelf
      </h2>

      <div className="mt-8 flex gap-7 overflow-x-auto border-b border-stone-300 px-1 pt-1 sm:mt-12 sm:gap-10">
        {categoryTabs.map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={category.slug === categorySlug}
            onClick={() => setCategorySlug(category.slug)}
            className="shrink-0 border-b-4 border-transparent py-3 font-serif text-xl text-stone-600 hover:text-stone-900 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:text-stone-900 sm:text-2xl"
          >
            {category.name}
          </button>
        ))}
      </div>

      {listings.length === 0 ? (
        <div className="py-24 text-center sm:py-36">
          <p className="font-serif text-4xl tracking-tight text-balance sm:text-5xl">
            Nothing on this shelf yet
          </p>
          <p className="mt-4 text-lg text-stone-600">Try another word or category.</p>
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
          <div className="mt-10 sm:mt-16">
            <ListingCard
              listing={leadListing}
              isLead
              isSaved={savedIds.includes(leadListing.id)}
              onToggleSave={toggleSave}
            />
          </div>

          {/* CSS columns give the masonry look: cards stack down each column. */}
          <ul className="mt-12 columns-2 gap-4 sm:mt-24 sm:gap-10 lg:columns-3">
            {otherListings.map((listing) => (
              <li key={listing.id} className="mb-8 break-inside-avoid p-1 sm:mb-14">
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
        className="mt-8 rounded border border-dashed border-stone-500 px-4 py-2 text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Prototype: preview empty state
      </button>
    </section>
  )
}

export default Feed
