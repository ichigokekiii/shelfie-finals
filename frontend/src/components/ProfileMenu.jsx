import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import useAuth from '../auth/useAuth'
import controlStyle from './controlStyle'
import Icon from './Icon'

const menuItem =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand'

const pageLinks = [
  { label: 'My listings', icon: 'listings', to: '/me/listings' },
  { label: 'Saved', icon: 'bookmark', to: '/me/saved' },
]

// The avatar button and the small menu it opens. Only render it for a signed-in user.
function ProfileMenu() {
  const { user, logout } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  // A ref points at a real element on the page, so we can ask what is inside it or focus it.
  const wrapperRef = useRef(null)
  const buttonRef = useRef(null)
  // useId gives each menu its own id, so the avatar button points at the right one.
  const menuId = useId()

  function closeAndRefocus() {
    setIsOpen(false)
    buttonRef.current.focus()
  }

  // The menu stays open, so the user can see the progress and any error.
  async function handleSignOut() {
    setSignOutError('')
    setIsSigningOut(true)
    try {
      await logout()
    } catch {
      setSignOutError('Could not log out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  // While the menu is open, listen on the whole page for Escape and for presses outside it.
  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      buttonRef.current.focus()
    }

    function handlePointerDown(event) {
      if (!wrapperRef.current.contains(event.target)) setIsOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [isOpen])

  // Tabbing past the last item also closes the menu.
  function handleBlur(event) {
    const next = event.relatedTarget
    if (next && !event.currentTarget.contains(next)) setIsOpen(false)
  }

  return (
    <div ref={wrapperRef} onBlur={handleBlur}>
      {/* On phones the name is hidden, leaving the avatar and the arrow. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Account: ${user.name}`}
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen(!isOpen)}
        className={`${controlStyle} flex items-center gap-2 pr-3 pl-1.5`}
      >
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-brand font-semibold text-white">
          {user.name.charAt(0).toUpperCase()}
        </span>
        <span className="hidden max-w-40 truncate font-serif text-lg md:inline md:text-xl">{user.name}</span>
        <Icon name="chevron" className={`size-4 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Placed against the header, so it opens just below it, on the page's right gutter. */}
      <div
        id={menuId}
        hidden={!isOpen}
        className="absolute top-full right-4 z-20 mt-1 w-60 rounded-xl bg-paper p-2 shadow-[0_8px_30px_rgb(0_0_0/0.16)] sm:right-6 lg:right-8"
      >
        <Link to="/me/about" onClick={closeAndRefocus} className="mb-2 block min-h-11 rounded-lg px-3 py-1 hover:bg-line/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
          <span className="block font-serif text-xl wrap-anywhere">{user.name}</span>
          <span className="block text-sm text-muted">Signed in</span>
        </Link>
        <ul>
          <li className="mb-1">
            <Link to="/sell" onClick={closeAndRefocus} className={`${menuItem} bg-brand text-white hover:bg-ink`}>
              <Icon name="plus" className="size-5" />
              Sell an item
            </Link>
          </li>
          {pageLinks.map((item) => (
            <li key={item.to}>
              <Link to={item.to} onClick={closeAndRefocus} className={`${menuItem} hover:bg-line/70`}>
                <Icon name={item.icon} className="size-5" />
                {item.label}
              </Link>
            </li>
          ))}
          <li className="mt-1 border-t border-line pt-1">
            <button type="button" onClick={handleSignOut} disabled={isSigningOut} className={`${menuItem} hover:bg-line/70 disabled:opacity-60`}>
              <Icon name="signOut" className="size-5" />
              {isSigningOut ? 'Signing out…' : 'Sign out'}
            </button>
          </li>
        </ul>
        {signOutError && (
          <p role="alert" className="px-3 pt-2 pb-1 text-sm text-danger">
            {signOutError}
          </p>
        )}
      </div>
    </div>
  )
}

export default ProfileMenu
