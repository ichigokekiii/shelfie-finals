import { useEffect, useRef, useState } from 'react'
import api, { getCsrfCookie, setUnauthorizedHandler } from '../lib/api'
import AuthContext from './AuthContext'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const restoration = useRef(null)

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
    setUnauthorizedHandler(() => setUser(null))
    return () => setUnauthorizedHandler(null)
  }, [])

  function finishAuthChange(nextUser) {
    // A late session check must not overwrite a successful login or logout.
    restoration.current?.abort()
    setUser(nextUser)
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
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}
