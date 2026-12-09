import { useEffect, useRef, useState } from 'react'
import api, { getCsrfCookie, setUnauthorizedHandler } from '../lib/api'
import AuthContext from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  // True when a signed-in member got a 401, so the login page can say why.
  const [sessionExpired, setSessionExpired] = useState(false)
  const restoration = useRef(null)
  const userRef = useRef(null)
  // Created once, so an effect that depends on it does not re-run on every render.
  const clearSessionExpired = useRef(() => setSessionExpired(false)).current

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    restoration.current = controller

    async function restoreSession() {
      try {
        const response = await api.get('/user', { signal, timeout: 10000 })
        if (!signal.aborted) {
          setUser(response.data.data ?? null)
        }
      } catch {
        if (!signal.aborted) {
          setUser(null)
        }
      } finally {
        if (!signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    restoreSession()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    // Any other call that gets 401 means the session ended, so show the user as signed out.
    // A guest who gets a 401 has nothing to expire, so only a signed-in member sees the message.
    setUnauthorizedHandler(() => {
      if (userRef.current) {
        setUser(null)
        setSessionExpired(true)
      }
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // The handler above is set once, so it reads the latest user from this ref.
  useEffect(() => {
    userRef.current = user
  }, [user])

  function finishAuthChange(nextUser) {
    // A late session check must not overwrite a successful login or logout.
    restoration.current?.abort()
    setUser(nextUser)
    setSessionExpired(false)
    setIsLoading(false)
  }

  // Lets a screen, such as edit profile, replace the user after saving.
  function updateUser(nextUser) {
    setUser(nextUser)
  }

  async function signIn(path, fields) {
    await getCsrfCookie()
    const response = await api.post(path, fields)
    const signedInUser = response.data.data
    finishAuthChange(signedInUser)
    return signedInUser
  }

  function login(fields) {
    return signIn('/login', fields)
  }

  function register(fields) {
    return signIn('/register', fields)
  }

  async function logout() {
    try {
      await api.post('/logout')
    } catch (error) {
      if (error.response?.status !== 401) {
        throw error
      }
    }

    finishAuthChange(null)
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, sessionExpired, clearSessionExpired, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}
