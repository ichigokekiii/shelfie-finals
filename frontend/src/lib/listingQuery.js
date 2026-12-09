import { conditionLabels } from '../components/conditions'

const sorts = ['newest', 'cheapest', 'priciest']

// The URL holds prices in pesos. A price is valid only as plain digits with up to two decimals,
// so "0x10", "1e21" and "-5" are dropped.
export function cleanPrice(value) {
  const text = (value ?? '').trim()
  return /^\d+(\.\d{1,2})?$/.test(text) ? text : ''
}

// Turns the address's ?query=... into a clean object. Bad values are dropped, never thrown.
export function readFeedParams(searchParams) {
  const category = searchParams.get('category') ?? ''
  const condition = searchParams.get('condition') ?? ''
  const sort = searchParams.get('sort') ?? ''
  let minPrice = cleanPrice(searchParams.get('min_price'))
  let maxPrice = cleanPrice(searchParams.get('max_price'))

  // A backwards range would match nothing, so swap the two.
  if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
    ;[minPrice, maxPrice] = [maxPrice, minPrice]
  }

  return {
    q: (searchParams.get('q') ?? '').trim(),
    category: category === 'all' ? '' : category,
    condition: Object.hasOwn(conditionLabels, condition) ? condition : '',
    min_price: minPrice,
    max_price: maxPrice,
    sort: sorts.includes(sort) ? sort : 'newest',
  }
}

// The filters for getListings. The API wants centavos and no empty values. The page number is passed separately.
export function toApiQuery(params) {
  const query = {}
  if (params.q) query.q = params.q
  if (params.category) query.category = params.category
  if (params.condition) query.condition = params.condition
  if (params.min_price !== '') query.min_price = Math.round(Number(params.min_price) * 100)
  if (params.max_price !== '') query.max_price = Math.round(Number(params.max_price) * 100)
  query.sort = params.sort
  return query
}

// The part after "?" for the address bar. Default values are left out to keep it short.
export function toSearchString(params) {
  const search = new URLSearchParams()
  if (params.q) search.set('q', params.q)
  if (params.category) search.set('category', params.category)
  if (params.condition) search.set('condition', params.condition)
  if (params.min_price !== '') search.set('min_price', params.min_price)
  if (params.max_price !== '') search.set('max_price', params.max_price)
  if (params.sort !== 'newest') search.set('sort', params.sort)
  return search.toString()
}
