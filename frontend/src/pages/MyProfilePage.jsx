import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { getMyListings } from '../api/listings'
import { getMyPurchaseRequests } from '../api/purchaseRequests'
import { getSaves } from '../api/saves'
import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'
import AboutDetails from '../components/profile/AboutDetails'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import ErrorMessage from '../components/ErrorMessage'
import { textLink } from '../components/linkStyles'
import MyListings from '../components/profile/MyListings'
import ProfileTabs from '../components/profile/ProfileTabs'
import PurchaseRequests from '../components/profile/PurchaseRequests'
import SavedListings from '../components/profile/SavedListings'

// Which function loads the data for each tab. The about tab needs no request.
const pageLoaders = { '/me/listings': getMyListings, '/me/saved': getSaves }

export default function MyProfilePage() {
  const { user } = useAuth()
  // The address decides which tab shows, such as /me/saved.
  const { pathname } = useLocation()

  // "items" holds the listings of the current tab. "requests" holds { incoming, outgoing }.
  const [status, setStatus] = useState('loading')
  const [items, setItems] = useState([])
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] })
  const [page, setPage] = useState({ current: 1, last: 1 })
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreFailed, setLoadMoreFailed] = useState(false)
  // Changing this number runs the loading effect again, which is how Retry works.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (pathname === '/me/about') {
      return
    }

    // Ignore an answer that arrives after the person left this tab.
    let isCurrent = true
    setStatus('loading')
    setItems([])

    async function load() {
      try {
        if (pathname === '/me/requests') {
          const result = await getMyPurchaseRequests()
          if (isCurrent) {
            setRequests({ incoming: result.incoming, outgoing: result.outgoing })
          }
        } else {
          const result = await pageLoaders[pathname]()
          if (isCurrent) {
            setItems(result.data)
            setPage({ current: result.meta.current_page, last: result.meta.last_page })
          }
        }
        if (isCurrent) {
          setLoadMoreFailed(false)
          setStatus('ready')
        }
      } catch {
        if (isCurrent) {
          setStatus('error')
        }
      }
    }

    if (pathname in pageLoaders || pathname === '/me/requests') {
      load()
    }
    return () => {
      isCurrent = false
    }
  }, [pathname, attempt])

  // Loads the requests again without the loading message. The listings reload when their tab opens.
  async function refreshRequests() {
    try {
      const result = await getMyPurchaseRequests()
      setRequests({ incoming: result.incoming, outgoing: result.outgoing })
    } catch {
      // The row already shows the accepted answer, so keep it.
    }
  }

  async function handleLoadMore() {
    setIsLoadingMore(true)
    setLoadMoreFailed(false)
    try {
      const result = await pageLoaders[pathname](page.current + 1)
      setItems((current) => [...current, ...result.data])
      setPage({ current: result.meta.current_page, last: result.meta.last_page })
    } catch {
      setLoadMoreFailed(true)
    } finally {
      setIsLoadingMore(false)
    }
  }

  const loadMore = page.current < page.last && (
    <div className="mt-8 text-center">
      {loadMoreFailed && <p role="alert" className="mb-3 text-danger">Could not load more. Please try again.</p>}
      <Button variant="secondary" disabled={isLoadingMore} onClick={handleLoadMore}>
        {isLoadingMore ? 'Loading...' : 'Load more'}
      </Button>
    </div>
  )

  function renderTab() {
    if (pathname === '/me/about') {
      return <AboutDetails user={user} />
    }
    if (status === 'loading') {
      return <p role="status" className="py-16 text-center text-muted">Loading…</p>
    }
    if (status === 'error') {
      return <ErrorMessage message="Could not load this tab." onRetry={() => setAttempt((count) => count + 1)} />
    }
    if (pathname === '/me/listings') {
      return (
        <>
          <MyListings listings={items} />
          {loadMore}
        </>
      )
    }
    if (pathname === '/me/saved') {
      return (
        <>
          <SavedListings listings={items} />
          {loadMore}
        </>
      )
    }
    if (pathname === '/me/requests') {
      return <PurchaseRequests incoming={requests.incoming} outgoing={requests.outgoing} onAccepted={refreshRequests} />
    }
    return null
  }

  return (
    <AppLayout>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Avatar person={user} className="size-20 text-3xl" />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="font-serif text-4xl tracking-tight wrap-anywhere sm:text-5xl">{user.name}</h1>
          {user.location && <p className="mt-1 text-muted">{user.location}</p>}
        </div>
        <Link to="/me/edit" className={textLink}>Edit profile</Link>
      </div>

      <ProfileTabs current={pathname} />

      <div className="pt-8">{renderTab()}</div>
    </AppLayout>
  )
}
