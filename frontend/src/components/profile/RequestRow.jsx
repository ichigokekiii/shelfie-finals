import { Link } from 'react-router'
import formatPeso from '../../lib/formatPeso'

const statusLabels = { pending: 'Waiting', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled' }

// One purchase request. "who" is the line that says who asked, and "children" are its buttons.
function RequestRow({ request, who, children }) {
  const { listing } = request

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-5">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
        {listing.image_url ? (
          <img src={listing.image_url} alt="" className="size-16 shrink-0 rounded-lg bg-line object-cover" />
        ) : (
          <span aria-hidden="true" className="size-16 shrink-0 rounded-lg bg-line" />
        )}
        <div className="min-w-0">
          <Link
            to={`/listings/${listing.id}`}
            className="block truncate rounded font-serif text-lg underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {listing.title}
          </Link>
          <p className="font-semibold tabular-nums">{formatPeso(listing.price_centavos)}</p>
          <p className="text-sm text-muted">
            {who} · {statusLabels[request.status]}
          </p>
        </div>
      </div>
      {request.status === 'pending' && <div className="flex items-center gap-4">{children}</div>}
    </li>
  )
}

export default RequestRow
