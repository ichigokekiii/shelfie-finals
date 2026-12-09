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
    if (parts[0] !== 'items' || parts.length < 3) {
      continue
    }
    const index = parts[1]
    const field = parts.slice(2).join('.')
    itemErrors[index] = { ...itemErrors[index], [field]: messages[0] }
  }
  return itemErrors
}
