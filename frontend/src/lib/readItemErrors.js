// Turns a 422 from the publish route into { [itemIndex]: { [field]: message } }.
// Laravel names each error after its place in the request, such as "items.1.price_centavos".
export default function readItemErrors(error) {
  const response = error.response
  if (response?.status !== 422) {
    return {}
  }

  const itemErrors = {}
  for (const [name, messages] of Object.entries(response.data?.errors ?? {})) {
    const parts = name.split('.')
    // "items" alone is not about one item. readFirstMessage picks it up.
    if (parts[0] !== 'items' || parts.length < 2) {
      continue
    }
    const index = parts[1]
    // "items.2" is about the whole item, so its field is called "item".
    const field = parts.length === 2 ? 'item' : parts.slice(2).join('.')
    itemErrors[index] = { ...itemErrors[index], [field]: messages[0] }
  }
  return itemErrors
}

// The first message of any 422 error, for problems that belong to no item or field.
export function readFirstMessage(error) {
  const errors = error.response?.status === 422 ? (error.response.data?.errors ?? {}) : {}
  return Object.values(errors)[0]?.[0] ?? ''
}
