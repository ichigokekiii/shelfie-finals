import { sampleListings } from './listings'

// The signed-in person, in the User shape. This is the same person as the seller "Dee".
export const sampleProfile = {
  id: 4,
  name: 'Dee',
  email: 'dee@example.com',
  role: 'member',
  location: 'Manila',
  avatar_url: null,
}

// Like GET /me/listings: includes sold items.
export const sampleMyListings = sampleListings.filter((listing) => listing.is_owner)

// Like GET /me/saves: available items only.
export const sampleSavedListings = sampleListings.filter(
  (listing) => listing.is_saved && listing.status === 'available',
)
