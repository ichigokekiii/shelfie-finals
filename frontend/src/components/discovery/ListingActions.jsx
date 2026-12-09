import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { startConversation } from '../../api/conversations'
import { createPurchaseRequest } from '../../api/purchaseRequests'
import useAuth from '../../auth/useAuth'
import Button from '../Button'
import { primaryLink } from '../linkStyles'
import MessageComposer from '../messages/MessageComposer'
import SaveButton from './SaveButton'

// What you can do with a listing depends on who you are and whether it is sold.
function ListingActions({ listing }) {
  const { user, isLoading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [isWriting, setIsWriting] = useState(false)
  // "idle", "sending", "sent" or "error" for the purchase request.
  const [requestState, setRequestState] = useState('idle')
  const [requestError, setRequestError] = useState('')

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

  async function handleMessage(body) {
    const conversation = await startConversation(listing.id, body)
    navigate(`/messages/${conversation.id}`)
  }

  async function handleAskToBuy() {
    setRequestState('sending')
    setRequestError('')
    try {
      await createPurchaseRequest(listing.id)
      setRequestState('sent')
    } catch (error) {
      setRequestState('error')
      // 409 means the item was sold, or you already asked.
      setRequestError(
        error.response?.status === 409
          ? 'This item is sold or you already sent a request.'
          : 'Could not send your request. Try again.',
      )
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3">
        <Button aria-expanded={isWriting} onClick={() => setIsWriting(!isWriting)}>Message seller</Button>
        <Button
          onClick={handleAskToBuy}
          disabled={requestState === 'sending' || requestState === 'sent'}
        >
          {requestState === 'sent' ? 'Request sent' : 'Ask to buy'}
        </Button>
      </div>
      {requestError && <p role="alert" className="mt-2 text-danger">{requestError}</p>}
      {requestState === 'sent' && (
        <p role="status" className="mt-2 text-sm text-muted">
          {listing.seller.name} can accept or decline. See it under Requests on your profile.
        </p>
      )}
      {isWriting && (
        <div className="mt-4">
          <MessageComposer
            onSend={handleMessage}
            autoFocus
            label={`Message to ${listing.seller.name}`}
            placeholder="Hi, is this still available?"
          />
        </div>
      )}
      <div className="mt-2">
        <SaveButton listingId={listing.id} title={listing.title} initialSaved={listing.is_saved} />
      </div>
    </div>
  )
}

export default ListingActions
