import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'
import Spinner from '../components/Spinner'
import FeedPage from './FeedPage'
import LandingPage from './LandingPage'

// "/" shows guests the landing page and members the feed.
export default function HomePage() {
  const { user, isLoading } = useAuth()

  // Wait for the session check, so a member never sees the landing page flash by.
  if (isLoading) {
    return <AppLayout><Spinner /></AppLayout>
  }

  return user ? <FeedPage /> : <LandingPage />
}
