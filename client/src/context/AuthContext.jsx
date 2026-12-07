import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'

const TOKEN_KEY = 'token'
const USER_KEY = 'user'

const AuthContext = createContext(null)

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

// The profile is cached next to the token so a page refresh knows who is
// logged in immediately, instead of waiting for a network request.
function readUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function storeSession(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch {
    // Storage can be unavailable (private mode, quota); the session just won't survive a refresh.
  }
}

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    // ignore
  }
}

function fetchProfile(token, signal) {
  return axios.get(`${import.meta.env.VITE_API_URL}/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  })
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken)
  const [user, setUser] = useState(readUser)
  const verifiedToken = useRef(null) // the token whose profile we have already confirmed

  const signOut = useCallback(() => {
    clearSession()
    verifiedToken.current = null
    setToken(null)
    setUser(null)
  }, [])

  // Called by the Login/Register pages after the API has issued a token.
  // The profile is fetched first, so token and user are set together.
  const signIn = useCallback(async (newToken) => {
    const res = await fetchProfile(newToken)
    storeSession(newToken, res.data)
    verifiedToken.current = newToken
    setToken(newToken)
    setUser(res.data)
    return res.data
  }, [])

  // On startup, confirm a stored token is still valid. An expired or
  // invalid one is discarded so the user isn't stuck half logged-in.
  useEffect(() => {
    if (!token || verifiedToken.current === token) return
    const controller = new AbortController()

    fetchProfile(token, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return
        verifiedToken.current = token
        storeSession(token, res.data)
        setUser(res.data)
      })
      .catch((err) => {
        if (axios.isCancel(err)) return
        if (err.response?.status === 401) signOut()
      })

    return () => controller.abort()
  }, [token, signOut])

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token), signIn, signOut }),
    [token, user, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
