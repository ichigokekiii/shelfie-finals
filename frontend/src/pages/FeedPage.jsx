import { useState } from 'react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import CategoryTabs from '../components/discovery/CategoryTabs'
import FilterPanel from '../components/discovery/FilterPanel'
import ListingGrid from '../components/discovery/ListingGrid'
import SearchBar from '../components/discovery/SearchBar'
import EmptyState from '../components/EmptyState'
import { sampleListings } from '../sample/listings'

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

export default function FeedPage() {
  const [search, setSearch] = useState('')
  const [categorySlug, setCategorySlug] = useState('all')
  const [filters, setFilters] = useState(noFilters)
  const [isPanelOpen, setIsPanelOpen] = useState(false)

  // Sold items never appear in the feed.
  const listings = sampleListings
    .filter((listing) => listing.status === 'available')
    .filter((listing) => categorySlug === 'all' || listing.category.slug === categorySlug)
    .filter((listing) => listing.title.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((listing) => matchesFilters(listing, filters))
    .sort((first, second) => compareListings(first, second, filters.sort))

  // The two price boxes count as one "price range" filter.
  const activeFilterCount = [
    filters.condition !== '',
    filters.minPrice !== '' || filters.maxPrice !== '',
    filters.sort !== 'newest',
  ].filter(Boolean).length

  function clearFilters() {
    setSearch('')
    setCategorySlug('all')
    setFilters(noFilters)
  }

  const searchBar = (
    <SearchBar
      search={search}
      onSearchChange={setSearch}
      activeFilterCount={activeFilterCount}
      isPanelOpen={isPanelOpen}
      onTogglePanel={() => setIsPanelOpen(!isPanelOpen)}
      panelId="feed-filters"
    />
  )

  return (
    <AppLayout search={searchBar}>
      <h1 className="sr-only">Browse listings</h1>
      <CategoryTabs selected={categorySlug} onSelect={setCategorySlug} />

      {isPanelOpen && (
        <FilterPanel id="feed-filters" filters={filters} onChange={setFilters} onClear={clearFilters} />
      )}

      <p role="status" className="sr-only">
        {listings.length === 1 ? '1 listing shown' : `${listings.length} listings shown`}
      </p>

      {listings.length === 0 && (
        <EmptyState
          title="Nothing on this shelf yet"
          message="Try another word, category or filter."
          action={<Button onClick={clearFilters}>Clear filters</Button>}
        />
      )}
      {listings.length > 0 && <h2 className="sr-only">Results</h2>}
      {/* The grid stays on the page when empty, so it remembers what you marked as saved. */}
      <div className="mt-4 sm:mt-6">
        <ListingGrid listings={listings} />
      </div>
    </AppLayout>
  )
}
