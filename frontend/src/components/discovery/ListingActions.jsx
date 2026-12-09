import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import useAuth from '../../auth/useAuth'
import Button from '../Button'
import { primaryLink, textLink } from '../linkStyles'

// What you can do with a listing depends on who you are and whether it is sold.
function ListingActions({ listing }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  const [isSaved, setIsSaved] = useState(listing.is_saved)

  if (isLoading) return null

  // The sample data marks some listings as owned, but a guest owns nothing.
  if (user && listing.is_owner) {
    return (
      <Link to={`/listings/${listing.id}/edit`} className={`${primaryLink} w-full`}>
        Edit listing
      </Link>
    )
  }

  if (listing.status === 'sold') {
    return <Link to="/browse" className={`${primaryLink} w-full`}>Browse other items</Link>
  }

  if (!user) {
    return (
      // "state" tells the login page where to send you back to.
      <Link to="/login" state={{ from: location }} className={`${primaryLink} w-full`}>
        Log in to contact {listing.seller.name}
      </Link>
    )
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        <Button disabled aria-describedby="actions-note">Message seller</Button>
        <Button disabled aria-describedby="actions-note">Ask to buy</Button>
      </div>
      <p id="actions-note" className="mt-2 text-sm text-muted">Messages and purchase requests are coming soon.</p>
      <button type="button" aria-pressed={isSaved} onClick={() => setIsSaved(!isSaved)} className={`${textLink} cursor-pointer font-semibold`}>
        {isSaved ? 'Saved' : 'Save'}
      </button>
      <p className="text-sm text-muted">Preview: a save is not kept after you leave this page.</p>
    </div>
  )
}

export default ListingActions
