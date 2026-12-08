import { useState } from 'react'
import { Link } from 'react-router'
import useAuth from '../auth/useAuth'

export default function SiteHeader() {
  const { user, isLoading, logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleLogout() {
    setLogoutError('')
    setIsLoggingOut(true)
    try {
      await logout()
    } catch {
      setLogoutError('Could not log out. Please try again.')
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="border-b border-stone-200 bg-paper">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="text-xl font-black tracking-tight">
          SHELFIE
        </Link>

        {user && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="min-w-0 wrap-anywhere">{user.name}</span>
            <Link to="/account" className="font-medium text-brand hover:underline">
              Account
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="rounded-md border border-stone-300 px-3 py-2 font-medium hover:bg-stone-100 disabled:opacity-60"
            >
              {isLoggingOut ? 'Logging out…' : 'Log out'}
            </button>
          </div>
        )}

        {!user && !isLoading && (
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link to="/login" className="font-medium text-brand hover:underline">
              Log in
            </Link>
            <Link to="/register" className="rounded-md bg-brand px-3 py-2 font-medium text-white hover:underline">
              Create account
            </Link>
          </div>
        )}
      </nav>
      {logoutError && (
        <p role="alert" className="mx-auto max-w-5xl px-4 pb-3 text-sm text-red-800">
          {logoutError}
        </p>
      )}
    </header>
  )
}
