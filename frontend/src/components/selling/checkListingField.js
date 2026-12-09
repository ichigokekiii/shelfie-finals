// A quick check in the browser. The server will still validate everything when saving exists.
const messages = {
  title: 'Enter a title.',
  description: 'Describe the item.',
  category_id: 'Choose a category.',
  price_pesos: 'Enter a price above 0.',
}

function checkListingField(name, value) {
  if (!messages[name]) {
    return ''
  }

  // A price must be at least 1 centavo, so 0.001 pesos (which rounds to 0 centavos) is refused.
  const isMissing =
    name === 'price_pesos' ? !(Math.round(Number(value) * 100) >= 1) : String(value).trim() === ''

  return isMissing ? messages[name] : ''
}

export default checkListingField
