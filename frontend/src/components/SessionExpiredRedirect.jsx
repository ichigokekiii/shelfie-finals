import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import useAuth from '../auth/useAuth'

// When the server ends a member's session, send them to the login page with a message.
function SessionExpiredRedirect() {
  const { sessionExpired, clearSessionExpired } = useAuth()
  const location = useLocation()

  // The message travels in the router state, so the flag can be cleared right away.
  useEffect(() => {
    if (sessionExpired) clearSessionExpired()
  }, [sessionExpired, clearSessionExpired])

  if (!sessionExpired || location.pathname === '/login') return null

  return <Navigate to="/login" replace state={{ from: location, sessionExpired: true }} />
}

export default SessionExpiredRedirect
