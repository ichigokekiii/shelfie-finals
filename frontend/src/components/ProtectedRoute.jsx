import { Navigate, Outlet, useLocation } from 'react-router'
import useAuth from '../auth/useAuth'

export default function ProtectedRoute() {
  const { user, isLoading, sessionExpired } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <p role="status" className="p-4">Loading…</p>
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location, sessionExpired }} />
  }

  return <Outlet />
}
