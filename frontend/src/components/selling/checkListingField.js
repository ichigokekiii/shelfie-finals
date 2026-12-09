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

  const isMissing = name === 'price_pesos' ? !(Number(value) > 0) : String(value).trim() === ''

  return isMissing ? messages[name] : ''
}

export default checkListingField
