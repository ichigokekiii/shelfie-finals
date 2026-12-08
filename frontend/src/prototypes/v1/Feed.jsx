import { useState } from 'react'
import { sampleCategories, sampleListings } from '../sampleData'
import Header from './Header'
import ListingCard from './ListingCard'

function Feed() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState(null) // null means "All"
  const [savedIds, setSavedIds] = useState(
    sampleListings.filter((listing) => listing.is_saved).map((listing) => listing.id),
  )
  const [isPreviewingEmpty, setIsPreviewingEmpty] = useState(false)

  const matches = sampleListings.filter((listing) => {
    const inCategory = categoryId === null || listing.category.id === categoryId
    const inSearch = listing.title.toLowerCase().includes(search.trim().toLowerCase())
    return inCategory && inSearch
  })
  const visibleListings = isPreviewingEmpty ? [] : matches
  const categoryTabs = [{ id: null, name: 'All' }, ...sampleCategories]

  function toggleSave(id) {
    if (savedIds.includes(id)) {
      setSavedIds(savedIds.filter((savedId) => savedId !== id))
      return
    }
    setSavedIds([...savedIds, id])
  }

  function clearFilters() {
    setSearch('')
    setCategoryId(null)
    setIsPreviewingEmpty(false)
  }

  return (
    <section aria-labelledby="v1-feed-title" className="bg-paper">
      <Header>
        <label htmlFor="v1-search" className="sr-only">
          Search listings
        </label>
        <input
          id="v1-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search listings"
          className="min-h-11 w-full max-w-xl rounded-full border border-stone-300 bg-white px-5 caret-brand placeholder:text-stone-600 focus-visible:outline-2 focus-visible:outline-brand"
        />
      </Header>

      <h1 id="v1-feed-title" className="sr-only">
        Home feed
      </h1>

      {/* The row scrolls sideways on narrow screens, so the page itself never does. */}
      <div role="group" aria-label="Categories" className="flex overflow-x-auto px-2 sm:px-4">
        {categoryTabs.map((category) => (
          <button
            key={category.id ?? 'all'}
            type="button"
            aria-pressed={category.id === categoryId}
            onClick={() => setCategoryId(category.id)}
            className="min-h-12 shrink-0 border-b-4 border-transparent px-5 text-sm hover:bg-stone-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand aria-pressed:border-brand aria-pressed:font-semibold lg:px-8"
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="px-4 py-4 sm:px-6">
        {visibleListings.length === 0 ? (
          <div className="mx-auto max-w-sm py-20 text-center">
            <h2 className="text-2xl font-bold">No listings found</h2>
            <p className="mt-2 text-stone-700">Try another word or category.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 min-h-11 rounded-lg bg-brand px-6 font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Clear filters
            </button>
          </div>
        ) : (
          // CSS columns make the masonry layout: cards stack down each column.
          <ul className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4 xl:columns-6">
            {visibleListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isSaved={savedIds.includes(listing.id)}
                onToggleSave={toggleSave}
              />
            ))}
          </ul>
        )}

        {/* Prototype-only control, not part of the design. */}
        <button
          type="button"
          aria-pressed={isPreviewingEmpty}
          onClick={() => setIsPreviewingEmpty(!isPreviewingEmpty)}
          className="mt-6 min-h-10 rounded border border-dashed border-stone-500 px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand"
        >
          Preview empty state: {isPreviewingEmpty ? 'on' : 'off'}
        </button>
      </div>
    </section>
  )
}

export default Feed
