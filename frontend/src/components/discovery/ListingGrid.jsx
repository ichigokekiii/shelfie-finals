import { useLocation, useNavigate } from 'react-router'
import useAuth from '../../auth/useAuth'
import Card from '../Card'
import useSaveState from './SaveButtonState'

// One card with its own bookmark state. A component of its own, because each card needs its own hook.
function SavableCard({ listing }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { isSaved, hasError, toggle } = useSaveState(listing.id, listing.is_saved)

  function handleToggle() {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }
    toggle()
  }

  return (
    <>
      <Card
        listing={listing}
        isSaved={isSaved}
        // Nobody saves their own item.
        onToggleSave={listing.is_owner ? undefined : handleToggle}
      />
      {hasError && <p role="alert" className="text-sm text-danger">Could not save {listing.title}.</p>}
    </>
  )
}

// The masonry grid of listing cards. CSS columns stack the cards down each column.
function ListingGrid({ listings, columns = 'md:columns-3 lg:columns-4 xl:columns-6' }) {
  return (
    <ul className={`columns-2 gap-4 sm:gap-6 ${columns}`}>
      {listings.map((listing) => (
        <li key={listing.id} className="mb-4 break-inside-avoid sm:mb-6">
          <SavableCard listing={listing} />
        </li>
      ))}
    </ul>
  )
}

export default ListingGrid
