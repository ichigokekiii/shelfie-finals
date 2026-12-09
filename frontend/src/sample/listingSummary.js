import { sampleListings } from './listings'

// Conversations and purchase requests carry a short version of a listing.
export default function listingSummary(id) {
  const listing = sampleListings.find((item) => item.id === id)

  return {
    id: listing.id,
    title: listing.title,
    price_centavos: listing.price_centavos,
    status: listing.status,
    image_url: listing.images[0]?.url ?? null,
  }
}
