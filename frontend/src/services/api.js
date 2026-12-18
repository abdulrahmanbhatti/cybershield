import axios from 'axios'

// Single Axios instance for the whole app. Vite proxies /api to Flask (127.0.0.1:5000).
const api = axios.create({ baseURL: '/api', timeout: 30000 })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cybershield_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    // Session expired / invalid token -> clear it and go to login (but not for login itself).
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      localStorage.removeItem('cybershield_token')
      localStorage.removeItem('cybershield_user')
      if (window.location.pathname !== '/login') window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Backend errors look like { error: "message" }
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.error || error?.response?.data?.message || (error?.code === 'ERR_NETWORK' ? 'Cannot connect to the server. Is the backend running on port 5000?' : fallback)
}

export default api
