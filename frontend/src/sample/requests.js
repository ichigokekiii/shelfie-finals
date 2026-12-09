import { sampleSellers } from './listings'
import listingSummary from './listingSummary'

const [, ben, carla, dee] = sampleSellers

// Like the "data" of GET /me/purchase-requests.
// "incoming" are requests for my items. "outgoing" are requests I sent.
export const samplePurchaseRequests = {
  incoming: [
    { id: 4, status: 'pending', listing: listingSummary(13), buyer: ben, created_at: '2026-12-09T09:10:00Z' },
    { id: 3, status: 'accepted', listing: listingSummary(15), buyer: carla, created_at: '2026-12-04T11:00:00Z' },
  ],
  outgoing: [
    { id: 2, status: 'pending', listing: listingSummary(2), buyer: dee, created_at: '2026-12-08T15:00:00Z' },
    { id: 1, status: 'declined', listing: listingSummary(7), buyer: dee, created_at: '2026-12-05T10:00:00Z' },
  ],
}
