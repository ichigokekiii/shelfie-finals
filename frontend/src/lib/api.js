import axios from 'axios'

// One shared client, so every request sends the login cookie the same way.
const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
})

export default api
