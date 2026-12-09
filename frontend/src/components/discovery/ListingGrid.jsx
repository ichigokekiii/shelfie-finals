import { useState } from 'react'
import useAuth from '../../auth/useAuth'
import Card from '../Card'

// The masonry grid of listing cards. CSS columns stack the cards down each column.
function ListingGrid({ listings, columns = 'md:columns-3 lg:columns-4 xl:columns-6' }) {
  const { user } = useAuth()
  // Only the clicks made on this screen, such as { 3: true }. Nothing is sent to the server yet.
  const [savedChanges, setSavedChanges] = useState({})

  function isSaved(listing) {
    return savedChanges[listing.id] ?? listing.is_saved
  }

  function toggleSave(listing) {
    setSavedChanges({ ...savedChanges, [listing.id]: !isSaved(listing) })
  }

  return (
    <>
      <ul className={`columns-2 gap-4 sm:gap-6 ${columns}`}>
        {listings.map((listing) => (
          <li key={listing.id} className="mb-4 break-inside-avoid sm:mb-6">
            <Card
              listing={listing}
              isSaved={isSaved(listing)}
              // Guests cannot save, and nobody saves their own item.
              onToggleSave={user && !listing.is_owner ? () => toggleSave(listing) : undefined}
            />
          </li>
        ))}
      </ul>
      {user && listings.length > 0 && (
        <p className="mt-2 text-sm text-muted">Preview: saved marks are not kept after you leave this page.</p>
      )}
    </>
  )
}

export default ListingGrid
