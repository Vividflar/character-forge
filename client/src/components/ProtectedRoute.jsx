import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Wrap any page that needs a logged-in user. This only improves the experience:
// the real security is the JwtAuthGuard on the API, which checks the token on every request.
export default function ProtectedRoute({ children }) {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) {
    // Remember where they were headed so login can send them back
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}
