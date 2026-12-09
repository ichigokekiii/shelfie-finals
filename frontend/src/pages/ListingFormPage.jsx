import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { getCategories } from '../api/categories'
import { getListing } from '../api/listings'
import AppLayout from '../components/AppLayout'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import { textLink } from '../components/linkStyles'
import ListingForm from '../components/selling/ListingForm'
import Spinner from '../components/Spinner'
import NotFoundPage from './NotFoundPage'

// Used by /listings/new (no id) and /listings/:id/edit.
export default function ListingFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [listing, setListing] = useState(null)
  const [categories, setCategories] = useState(null)
  // "loading", "ready", "not-found", "forbidden" or "failed".
  const [status, setStatus] = useState('loading')
  // Changing this number runs the loading effect again, for the Retry button.
  const [attempt, setAttempt] = useState(0)

  // Load the categories for the dropdown, and the listing when editing.
  // The cleanup ignores an answer that arrives after the seller left or moved to another listing.
  useEffect(() => {
    let isCancelled = false
    setStatus('loading')
    setListing(null)

    Promise.all([getCategories(), id ? getListing(id) : null])
      .then(([loadedCategories, loadedListing]) => {
        if (isCancelled) {
          return
        }
        setCategories(loadedCategories)
        setListing(loadedListing)
        setStatus(loadedListing && !loadedListing.is_owner ? 'forbidden' : 'ready')
      })
      .catch((error) => {
        if (isCancelled) {
          return
        }
        const code = error.response?.status
        setStatus(code === 404 ? 'not-found' : code === 403 ? 'forbidden' : 'failed')
      })

    return () => {
      isCancelled = true
    }
  }, [id, attempt])

  if (status === 'not-found') {
    return <NotFoundPage />
  }

  if (status === 'loading') {
    return (
      <AppLayout>
        <Spinner label="Loading the form" />
      </AppLayout>
    )
  }

  if (status === 'failed') {
    return (
      <AppLayout>
        <ErrorMessage message="We could not load the form." onRetry={() => setAttempt(attempt + 1)} />
      </AppLayout>
    )
  }

  if (status === 'forbidden') {
    return (
      <AppLayout>
        <EmptyState
          headingLevel="h1"
          title="This is not your listing"
          message="Only the seller can edit it."
          action={
            <Link to={`/listings/${id}`} className={textLink}>
              View the listing
            </Link>
          }
        />
      </AppLayout>
    )
  }

  // The key makes React start a fresh form when the address changes to another listing.
  return (
    <AppLayout>
      <ListingForm
        key={id ?? 'new'}
        categories={categories}
        listing={listing}
        onSaved={(saved) => navigate(`/listings/${saved.id}`)}
        onDeleted={() => navigate('/me/listings')}
      />
    </AppLayout>
  )
}
