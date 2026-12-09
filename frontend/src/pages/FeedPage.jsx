import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { getCategories } from '../api/categories'
import { getListings } from '../api/listings'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import CategoryTabs from '../components/discovery/CategoryTabs'
import FilterPanel from '../components/discovery/FilterPanel'
import ListingGrid from '../components/discovery/ListingGrid'
import SearchBar from '../components/discovery/SearchBar'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Spinner from '../components/Spinner'
import { cleanPrice, readFeedParams, toApiQuery, toSearchString } from '../lib/listingQuery'

export default function FeedPage() {
  // The filters live in the address (?q=mug&category=home), so a reload keeps them.
  const [searchParams, setSearchParams] = useSearchParams()
  const params = readFeedParams(searchParams)
  const queryString = toSearchString(params)

  // What you typed in the search box. The address holds it trimmed, so the box keeps its own copy.
  const [searchText, setSearchText] = useState(params.q)
  // When the address changes by itself (Back, Forward, Clear), the box copies it.
  const [lastQ, setLastQ] = useState(params.q)
  if (params.q !== lastQ) {
    setLastQ(params.q)
    if (params.q !== searchText.trim()) setSearchText(params.q)
  }
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const filtersButton = useRef(null)

  // Escape closes the panel and puts focus back on the button that opened it.
  useEffect(() => {
    if (!isPanelOpen) return undefined
    function closeOnEscape(event) {
      if (event.key !== 'Escape') return
      setIsPanelOpen(false)
      filtersButton.current?.focus()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isPanelOpen])
  // results is null until the first load, then { query, listings, page, lastPage }.
  const [results, setResults] = useState(null)
  // The query that failed to load, or null. A new query is never counted as failed.
  const [failedQuery, setFailedQuery] = useState(null)
  const [hasMoreFailed, setHasMoreFailed] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  // The category tabs. If they fail to load, the feed still works with only the "All" tab.
  const [categories, setCategories] = useState([])

  useEffect(() => {
    let isStale = false
    getCategories()
      .then((list) => {
        if (!isStale) setCategories(list)
      })
      .catch(() => {})
    return () => {
      isStale = true
    }
  }, [])

  // Load page 1 whenever the filters in the address change. The old cards stay until the new ones arrive.
  useEffect(() => {
    let isStale = false
    // The effect only depends on the text, so it reads the filters back out of that text.
    getListings(toApiQuery(readFeedParams(new URLSearchParams(queryString))), 1)
      .then((response) => {
        if (isStale) return
        setResults({
          query: queryString,
          listings: response.data,
          page: response.meta.current_page,
          lastPage: response.meta.last_page,
        })
        setFailedQuery(null)
        setHasMoreFailed(false)
      })
      .catch(() => {
        if (!isStale) setFailedQuery(queryString)
      })
    // If the filters change again first, this answer is ignored.
    return () => {
      isStale = true
    }
  }, [queryString, reloadCount])

  function changeParams(changes, { replace = false } = {}) {
    setSearchParams(toSearchString({ ...params, ...changes }), { replace })
  }

  function changeSearch(text) {
    setSearchText(text)
    changeParams({ q: text.trim() }, { replace: true })
  }

  function changeFilters({ condition, minPrice, maxPrice, sort }) {
    // Replace, so typing "500" in a price box adds one history entry at most, not three.
    changeParams({ condition, min_price: minPrice, max_price: maxPrice, sort }, { replace: true })
  }

  function clearFilters() {
    setSearchText('')
    setSearchParams('')
  }

  async function loadMore() {
    setIsLoadingMore(true)
    setHasMoreFailed(false)
    try {
      const response = await getListings(toApiQuery(params), results.page + 1)
      // Add the new page, skipping any card that is already shown.
      setResults((current) => {
        if (current.query !== queryString) return current
        const shownIds = current.listings.map((listing) => listing.id)
        const added = response.data.filter((listing) => !shownIds.includes(listing.id))
        return {
          ...current,
          listings: [...current.listings, ...added],
          page: response.meta.current_page,
          lastPage: response.meta.last_page,
        }
      })
    } catch {
      setHasMoreFailed(true)
    }
    setIsLoadingMore(false)
  }

  // The price boxes show what is in the address, so typing "5" on the way to "500" is not swapped.
  const panelFilters = {
    condition: params.condition,
    minPrice: cleanPrice(searchParams.get('min_price') ?? ''),
    maxPrice: cleanPrice(searchParams.get('max_price') ?? ''),
    sort: params.sort,
  }

  // The two price boxes count as one "price range" filter.
  const activeFilterCount = [
    params.condition !== '',
    params.min_price !== '' || params.max_price !== '',
    params.sort !== 'newest',
  ].filter(Boolean).length

  // A search word or a category tab also counts as a filter.
  const hasActiveFilter = activeFilterCount > 0 || params.q !== '' || params.category !== ''

  const searchBar = (
    <SearchBar
      search={searchText}
      onSearchChange={changeSearch}
      activeFilterCount={activeFilterCount}
      isPanelOpen={isPanelOpen}
      onTogglePanel={() => setIsPanelOpen(!isPanelOpen)}
      panelId="feed-filters"
      buttonRef={filtersButton}
    />
  )

  const hasLoadFailed = failedQuery === queryString
  // True on the first load, and again while a changed filter waits for its cards.
  const isLoading = !hasLoadFailed && (results === null || results.query !== queryString)
  const listings = results?.listings ?? []
  const hasMore = results !== null && results.page < results.lastPage

  return (
    <AppLayout search={searchBar}>
      <h1 className="sr-only">Browse listings</h1>
      <CategoryTabs categories={categories} selected={params.category || 'all'} onSelect={(slug) => changeParams({ category: slug === 'all' ? '' : slug })} />

      {isPanelOpen && (
        <FilterPanel id="feed-filters" filters={panelFilters} onChange={changeFilters} onClear={clearFilters} />
      )}

      {isLoading && <Spinner label="Loading listings" />}
      {hasLoadFailed && (
        <ErrorMessage
          message="Could not load the listings."
          onRetry={() => {
            setFailedQuery(null)
            setReloadCount(reloadCount + 1)
          }}
        />
      )}

      {/* Old cards stay while new ones load, but not under an error for the new filters. */}
      {results !== null && !hasLoadFailed && (
        <>
          <p role="status" className="sr-only">
            {listings.length === 1 ? '1 listing shown' : `${listings.length} listings shown`}
          </p>

          {listings.length === 0 && (
            hasActiveFilter ? (
              <EmptyState
                title="No matches for these filters"
                message="Try another word, category or filter."
                action={<Button onClick={clearFilters}>Clear filters</Button>}
              />
            ) : (
              <EmptyState title="Nothing on this shelf yet" message="Check back soon, new things are listed every day." />
            )
          )}
          {listings.length > 0 && <h2 className="sr-only">Results</h2>}
          {/* The grid stays on the page when empty, so it remembers what you marked as saved. */}
          <div className="mt-4 sm:mt-6">
            <ListingGrid listings={listings} />
          </div>

          {hasMoreFailed && <ErrorMessage message="Could not load more listings." onRetry={loadMore} />}
          {hasMore && !hasMoreFailed && (
            <div className="mt-8 flex justify-center">
              <Button onClick={loadMore} disabled={isLoadingMore}>
                {isLoadingMore ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          )}
        </>
      )}
    </AppLayout>
  )
}
