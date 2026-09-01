import axios from 'axios'

// Support Vercel production: use VITE_API_URL if set, fallback to Vite proxy (empty)
const BASE_URL = import.meta.env.VITE_API_URL || ''

console.log('🔗 API Base URL:', BASE_URL || '/ (using Vite proxy)')

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
})

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log('📤 Request:', config.method.toUpperCase(), config.url)
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log('📥 Response:', response.status, response.config.url)
    return response.data
  },
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('⏰ Request timeout:', error.config?.url)
    } else if (error.response) {
      console.error('API Error:', error.response.status, error.response.data)
    } else if (error.request) {
      console.error('❌ Network Error - No response:', error.config?.url)
      console.error('💡 Pastikan backend running: curl http://localhost:2010/health')
    } else {
      console.error('API Error:', error.message)
    }
    return Promise.reject(error)
  }
)

export const API = {
  health: () => apiClient.get('/health'),
  
  docker: {
    containers: {
      list: () => apiClient.get('/api/v1/docker/containers'),
      get: (id) => apiClient.get(`/api/v1/docker/containers/${id}`),
      stats: (id) => apiClient.get(`/api/v1/docker/containers/${id}/stats`),
      logs: (id, lines = 100) => apiClient.get(`/api/v1/docker/containers/${id}/logs?lines=${lines}`),
      start: (id) => apiClient.post(`/api/v1/docker/containers/${id}/start`),
      stop: (id) => apiClient.post(`/api/v1/docker/containers/${id}/stop`),
      restart: (id) => apiClient.post(`/api/v1/docker/containers/${id}/restart`),
    }
  },
  
  server: {
    status: () => apiClient.get('/api/v1/server/status'),
    metrics: () => apiClient.get('/api/v1/server/metrics'),
  },
  
  alerts: {
    list: () => apiClient.get('/api/v1/alerts/'),
    ack: (id) => apiClient.post(`/api/v1/alerts/${id}/acknowledge`),
    resolve: (id) => apiClient.post(`/api/v1/alerts/${id}/resolve`),
  },
  
  ai: {
    chat: (message) => apiClient.post('/api/v1/ai/chat', { message }),
    analyze: (container) => apiClient.post(`/api/v1/ai/analyze/${container}`),
  },
  
  incidents: {
    list: () => apiClient.get('/api/v1/incidents'),
    get: (id) => apiClient.get(`/api/v1/incidents/${id}`),
  },
}

export default API
