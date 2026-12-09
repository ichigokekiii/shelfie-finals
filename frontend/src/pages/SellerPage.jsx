import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getPublicProfile } from '../api/profile'
import AppLayout from '../components/AppLayout'
import Avatar from '../components/Avatar'
import ListingGrid from '../components/discovery/ListingGrid'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import { primaryLink } from '../components/linkStyles'
import Spinner from '../components/Spinner'
import NotFoundPage from './NotFoundPage'

export default function SellerPage() {
  const { id } = useParams()
  // The answer for one seller: { id, seller, listings }, or { id, status } when it failed.
  const [result, setResult] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let isStale = false
    getPublicProfile(id)
      .then((body) => {
        if (isStale) return
        setResult({ id, seller: body.data, listings: body.listings })
      })
      .catch((error) => {
        if (!isStale) setResult({ id, status: error.response?.status ?? 0 })
      })
    return () => {
      isStale = true
    }
  }, [id, reloadCount])

  if (result === null || result.id !== id) {
    return <AppLayout><Spinner label="Loading profile" /></AppLayout>
  }

  if (result.status === 404) return <NotFoundPage />

  if (!result.seller) {
    return (
      <AppLayout>
        <ErrorMessage
          message="Could not load this profile."
          onRetry={() => {
            setResult(null)
            setReloadCount(reloadCount + 1)
          }}
        />
      </AppLayout>
    )
  }

  const { seller, listings } = result

  return (
    <AppLayout>
      <div className="flex items-center gap-4 border-b border-line pb-8">
        <Avatar person={seller} className="size-16 text-2xl sm:size-24 sm:text-4xl" />
        <div className="min-w-0">
          <h1 className="font-serif text-4xl tracking-tight wrap-anywhere sm:text-5xl">{seller.name}</h1>
          {seller.location && <p className="mt-1 text-lg text-muted">{seller.location}</p>}
        </div>
      </div>

      {listings.length === 0 ? (
        <EmptyState
          title="Nothing for sale right now"
          message={`${seller.name} has no available items.`}
          action={<Link to="/browse" className={primaryLink}>Browse other items</Link>}
        />
      ) : (
        <>
          <h2 className="mt-8 mb-4 font-serif text-2xl">For sale ({listings.length})</h2>
          {/* "key" gives each seller a fresh grid. */}
          <ListingGrid key={seller.id} listings={listings} />
        </>
      )}
    </AppLayout>
  )
}
