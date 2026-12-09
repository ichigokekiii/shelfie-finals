import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import useAuth from '../auth/useAuth'

// When the server ends a member's session, send them to the login page with a message.
function SessionExpiredRedirect() {
  const { sessionExpired, clearSessionExpired } = useAuth()
  const location = useLocation()

  // Clear the flag only after reaching /login. React Router changes pages a moment later, so
  // clearing it sooner lets ProtectedRoute redirect again without the message.
  useEffect(() => {
    if (sessionExpired && location.pathname === '/login') clearSessionExpired()
  }, [sessionExpired, location.pathname, clearSessionExpired])

  if (!sessionExpired || location.pathname === '/login') return null

  return <Navigate to="/login" replace state={{ from: location, sessionExpired: true }} />
}

export default SessionExpiredRedirect
