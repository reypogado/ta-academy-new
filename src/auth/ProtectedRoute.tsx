import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { HOME_BY_ROLE } from './roles'
import type { Role } from '../types'

/**
 * Gate for a route subtree. Redirects unauthenticated users to /login and
 * users whose role is not in `allow` to their own home dashboard.
 */
export function ProtectedRoute({ allow }: { allow: Role[] }) {
  const { firebaseUser, role, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <div className="centered-screen">Loading…</div>
  }
  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  if (role && !allow.includes(role)) {
    return <Navigate to={HOME_BY_ROLE[role]} replace />
  }
  return <Outlet />
}
