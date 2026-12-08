import { Link, useLocation } from 'react-router'
import useAuth from '../auth/useAuth'
import AppLayout from '../components/AppLayout'
import AboutDetails from '../components/profile/AboutDetails'
import Avatar from '../components/profile/Avatar'
import { textLink } from '../components/profile/linkStyles'
import MyListings from '../components/profile/MyListings'
import ProfileTabs from '../components/profile/ProfileTabs'
import PurchaseRequests from '../components/profile/PurchaseRequests'
import SavedListings from '../components/profile/SavedListings'
import { sampleMyListings, sampleSavedListings } from '../sample/profile'
import { samplePurchaseRequests } from '../sample/requests'

export default function MyProfilePage() {
  const { user } = useAuth()
  // The address decides which tab shows, such as /me/saved.
  const { pathname } = useLocation()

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

      <div className="pt-8">
        {pathname === '/me/listings' && <MyListings listings={sampleMyListings} />}
        {pathname === '/me/saved' && <SavedListings listings={sampleSavedListings} />}
        {pathname === '/me/requests' && (
          <PurchaseRequests incoming={samplePurchaseRequests.incoming} outgoing={samplePurchaseRequests.outgoing} />
        )}
        {pathname === '/me/about' && <AboutDetails user={user} />}
      </div>
    </AppLayout>
  )
}
