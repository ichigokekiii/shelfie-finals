import { useEffect, useState } from 'react'
import { updatePurchaseRequest } from '../../api/purchaseRequests'
import Button from '../Button'
import ErrorMessage from '../ErrorMessage'
import RequestRow from './RequestRow'

function PurchaseRequests({ incoming: firstIncoming, outgoing: firstOutgoing, onAccepted }) {
  // Copies of the lists, so an answered request changes on screen right away.
  const [incoming, setIncoming] = useState(firstIncoming)
  const [outgoing, setOutgoing] = useState(firstOutgoing)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  // When the parent sends new lists, such as after loading from the server, show those.
  useEffect(() => {
    setIncoming(firstIncoming)
    setOutgoing(firstOutgoing)
  }, [firstIncoming, firstOutgoing])

  // status is 'accepted' or 'declined' for the seller, 'cancelled' for the buyer.
  async function answer(request, status, setList) {
    setBusyId(request.id)
    setError('')
    try {
      const updated = await updatePurchaseRequest(request.id, status)
      // Show what the server answered, so the screen matches the database.
      setList((current) => current.map((item) => (item.id === request.id ? { ...item, ...updated } : item)))
      // Accepting also declines the other pending requests and sells the listing, so ask the server again.
      if (status === 'accepted' && onAccepted) {
        onAccepted()
      }
    } catch (problem) {
      if (problem.response?.status === 409) {
        setError('This item is no longer available.')
        // The item was sold to someone else, so ask the server for the real statuses.
        if (onAccepted) {
          onAccepted()
        }
      } else {
        setError('Could not update the request. Please try again.')
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="max-w-3xl">
      {error && <ErrorMessage message={error} />}

      <section aria-labelledby="incoming-heading" className="mt-6">
        <h2 id="incoming-heading" className="font-serif text-2xl">For your items</h2>
        {incoming.length === 0 && <p className="mt-2 text-muted">No one has asked to buy your items yet.</p>}
        <ul>
          {incoming.map((request) => (
            <RequestRow key={request.id} request={request} who={`From ${request.buyer.name}`}>
              <Button
                disabled={busyId === request.id}
                onClick={() => answer(request, 'accepted', setIncoming)}
                aria-label={`Accept ${request.buyer.name}'s request`}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                disabled={busyId === request.id}
                onClick={() => answer(request, 'declined', setIncoming)}
                aria-label={`Decline ${request.buyer.name}'s request`}
              >
                Decline
              </Button>
            </RequestRow>
          ))}
        </ul>
      </section>

      <section aria-labelledby="outgoing-heading" className="mt-10">
        <h2 id="outgoing-heading" className="font-serif text-2xl">Sent by you</h2>
        {outgoing.length === 0 && <p className="mt-2 text-muted">You have not asked to buy anything yet.</p>}
        <ul>
          {outgoing.map((request) => (
            <RequestRow key={request.id} request={request} who="You asked to buy">
              <Button
                variant="secondary"
                disabled={busyId === request.id}
                onClick={() => answer(request, 'cancelled', setOutgoing)}
                aria-label={`Cancel request for ${request.listing.title}`}
              >
                Cancel request
              </Button>
            </RequestRow>
          ))}
        </ul>
      </section>
    </div>
  )
}

export default PurchaseRequests
