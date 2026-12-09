// Stands in for the server's GET /listings until the routes exist. It reads the same query
// that listingQuery.toApiQuery builds, so connecting later only removes this file.
// Returns the same shape as a Laravel paginated response: { data, meta }.
function filterSample(listings, query, perPage = 24) {
  const { q = '', category = '', condition = '', min_price, max_price, sort = 'newest', page = 1 } = query

  const matches = listings
    // Sold and hidden listings never show in the feed.
    .filter((listing) => listing.status === 'available')
    .filter((listing) => !q || listing.title.toLowerCase().includes(q.toLowerCase()))
    .filter((listing) => !category || listing.category.slug === category)
    .filter((listing) => !condition || listing.condition === condition)
    .filter((listing) => min_price === undefined || listing.price_centavos >= min_price)
    .filter((listing) => max_price === undefined || listing.price_centavos <= max_price)
    .sort((first, second) => {
      if (sort === 'cheapest') return first.price_centavos - second.price_centavos
      if (sort === 'priciest') return second.price_centavos - first.price_centavos
      return second.created_at.localeCompare(first.created_at)
    })

  const start = (page - 1) * perPage
  return {
    data: matches.slice(start, start + perPage),
    meta: { current_page: page, last_page: Math.max(1, Math.ceil(matches.length / perPage)) },
  }
}

export default filterSample
