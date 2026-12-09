// Prices are stored as whole centavos, so 185000 means ₱1,850.
function formatPeso(centavos) {
  // Show centavos only when there are some, and then always two digits.
  const isWholePeso = centavos % 100 === 0

  const formatter = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: isWholePeso ? 0 : 2,
    maximumFractionDigits: 2,
  })

  return formatter.format(centavos / 100)
}

export default formatPeso
