import axios from 'axios'

// One shared client, so every request sends the login cookie the same way.
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
})

let unauthorizedHandler = null

// AuthProvider registers a function here that signs the user out in the UI.
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

// These calls expect a 401 when nobody is signed in, the password is wrong or the session already ended,
// so they must not trigger the sign-out (that would loop on the login page).
const pathsThatMayReturn401 = ['/user', '/login', '/register', '/logout']

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const path = error.config?.url
    if (error.response?.status === 401 && !pathsThatMayReturn401.includes(path)) {
      unauthorizedHandler?.()
    }
    // The error still reaches the caller, so each screen can react to it too.
    return Promise.reject(error)
  },
)

export function getCsrfCookie() {
  return api.get('/sanctum/csrf-cookie', { baseURL: '/' })
}

export default api
