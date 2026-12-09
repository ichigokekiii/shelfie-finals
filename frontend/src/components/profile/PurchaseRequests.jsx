import Button from '../Button'
import RequestRow from './RequestRow'

function PurchaseRequests({ incoming, outgoing }) {
  return (
    <div className="max-w-3xl">
      <p id="requests-note" className="text-sm text-muted">Answering and cancelling requests is not available yet.</p>

      <section aria-labelledby="incoming-heading" className="mt-6">
        <h2 id="incoming-heading" className="font-serif text-2xl">For your items</h2>
        {incoming.length === 0 && <p className="mt-2 text-muted">No one has asked to buy your items yet.</p>}
        <ul>
          {incoming.map((request) => (
            <RequestRow key={request.id} request={request} who={`From ${request.buyer.name}`}>
              <Button disabled aria-label={`Accept ${request.buyer.name}'s request`} aria-describedby="requests-note">
                Accept
              </Button>
              <Button variant="secondary" disabled aria-label={`Decline ${request.buyer.name}'s request`} aria-describedby="requests-note">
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
              <Button variant="secondary" disabled aria-label={`Cancel request for ${request.listing.title}`} aria-describedby="requests-note">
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
