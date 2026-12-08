import { Link } from 'react-router'
import useAuth from '../auth/useAuth'
import controlStyle from './controlStyle'
import Icon from './Icon'
import pageWidth from './pageWidth'
import ProfileMenu from './ProfileMenu'

const focusRing = 'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

// "children" is whatever a screen puts between the wordmark and the buttons, such as the search box.
function Header({ children }) {
  const { user, isLoading } = useAuth()

  return (
    // A screen with a search box draws its own line under the row below it.
    <header className={children ? '' : 'border-b border-line'}>
      {/* "relative" lets the profile menu position itself against this whole row. */}
      <div className={`${pageWidth} relative flex flex-wrap items-center gap-x-6 gap-y-2 py-3`}>
        <Link to="/" className={`flex min-h-11 items-center rounded font-serif text-2xl font-bold tracking-tight sm:text-3xl ${focusRing}`}>
          Shelfie
        </Link>

        {/* On phones the search box moves to its own line below the buttons. */}
        {children && <div className="order-last w-full md:order-none md:w-auto md:flex-1">{children}</div>}

        {user && (
          // The negative margin lines the account arrow up with the page's right edge.
          <nav aria-label="Main" className="-mr-3 ml-auto flex items-center gap-2">
            <Link to="/messages" aria-label="Messages" className={`${controlStyle} flex w-11 items-center justify-center`}>
              <Icon name="chat" className="size-6" />
            </Link>
            <ProfileMenu />
          </nav>
        )}

        {/* While the session is still being checked, show neither set of buttons. */}
        {!user && !isLoading && (
          <nav aria-label="Main" className="ml-auto flex items-center gap-2">
            <Link to="/login" className={`flex min-h-11 items-center rounded-full px-4 font-semibold hover:bg-line/70 ${focusRing}`}>
              Log in
            </Link>
            <Link to="/register" className={`flex min-h-11 items-center rounded-full bg-brand px-4 font-semibold text-white hover:bg-ink ${focusRing}`}>
              Create account
            </Link>
          </nav>
        )}
      </div>
    </header>
  )
}

export default Header
