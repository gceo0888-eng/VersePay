import axios from 'axios'
import { useAuthStore } from '../store/useAuthStore'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
})

// Rich mock data for demo mode
const now = Date.now()
const mockData = {
  '/api/wallet/me': {
    balance: 97280.50,
    walletTag: '@bemd18_orb',
    currency: 'ORB'
  },
  '/api/notifications/unread-count': { count: 3 },
  '/api/notifications': {
    content: [
      { id: '1', title: 'Money Received', message: 'You received 2,500.00 ORB from @rahul_dev', isRead: false, createdAt: new Date(now - 1800000).toISOString() },
      { id: '2', title: 'Money Received', message: 'You received 750.00 ORB from @alice_w', isRead: false, createdAt: new Date(now - 7200000).toISOString() },
      { id: '3', title: 'Transfer Successful', message: 'You sent 1,200.00 ORB to @john_doe', isRead: false, createdAt: new Date(now - 86400000).toISOString() },
      { id: '4', title: 'Money Received', message: 'You received 500.00 ORB from @priya_s', isRead: true, createdAt: new Date(now - 172800000).toISOString() },
      { id: '5', title: 'Welcome!', message: 'Your Orb wallet has been created with 1,00,000 ORB.', isRead: true, createdAt: new Date(now - 604800000).toISOString() },
    ]
  },
  '/api/transactions': {
    content: [
      { id: '1', direction: 'RECEIVED', senderWalletTag: '@rahul_dev', amount: 2500.00, createdAt: new Date(now - 1800000).toISOString(), referenceId: 'TXN-A9F2E1', note: 'Dinner split' },
      { id: '2', direction: 'SENT', receiverWalletTag: '@john_doe', amount: 1200.00, createdAt: new Date(now - 86400000).toISOString(), referenceId: 'TXN-B3C7D4', note: 'Rent share' },
      { id: '3', direction: 'RECEIVED', senderWalletTag: '@alice_w', amount: 750.00, createdAt: new Date(now - 172800000).toISOString(), referenceId: 'TXN-E5F8A2', note: '' },
      { id: '4', direction: 'SENT', receiverWalletTag: '@priya_s', amount: 350.00, createdAt: new Date(now - 259200000).toISOString(), referenceId: 'TXN-D1E9C3', note: 'Coffee' },
      { id: '5', direction: 'RECEIVED', senderWalletTag: '@priya_s', amount: 500.00, createdAt: new Date(now - 345600000).toISOString(), referenceId: 'TXN-F7A4B6', note: 'Birthday gift' },
    ],
    totalPages: 1
  },
  '/api/wallet/qr': { qrCode: '' },
  '/api/users/me': { id: 'demo-123', username: 'bemd18', email: 'bemd@demo.com', fullName: 'Mitesh Demo' },
}

// Request Interceptor
api.interceptors.request.use(async (config) => {
  const { token, isDemo } = useAuthStore.getState()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Mock responses for demo mode
  if (isDemo && config.url) {
    await new Promise(r => setTimeout(r, 400 + Math.random() * 300))

    // Handle POST /send
    if (config.url.includes('/api/transactions/send')) {
      const body = JSON.parse(config.data)
      return Promise.reject({
        config,
        isMock: true,
        data: {
          data: {
            id: 'TX-' + Math.random().toString(36).substr(2, 8),
            direction: 'SENT',
            amount: body.amount,
            receiverWalletTag: body.receiverWalletTag,
            referenceId: 'TXN-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
            createdAt: new Date().toISOString(),
          }
        }
      })
    }

    // Handle PUT (notifications, profile)
    if (config.method === 'put') {
      if (config.url.includes('/api/users/me')) {
        const body = JSON.parse(config.data)
        return Promise.reject({ config, isMock: true, data: { data: { ...mockData['/api/users/me'], ...body } } })
      }
      return Promise.reject({ config, isMock: true, data: { data: {} } })
    }

    // Handle GET endpoints
    const matchKey = Object.keys(mockData).find(key => config.url.includes(key))
    if (matchKey) {
      return Promise.reject({ config, isMock: true, data: { data: mockData[matchKey] } })
    }
  }

  return config
})

// Response interceptor — handle mock rejections and real 401 refresh
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Resolve mock rejections as successful responses
    if (error.isMock) {
      return Promise.resolve({ data: { success: true, data: error.data.data } })
    }

    const originalRequest = error.config
    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { refreshToken } = useAuthStore.getState()
      if (!refreshToken) throw new Error('No refresh token')

      const res = await axios.post(
        `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'}/api/auth/refresh`,
        { refreshToken }
      )

      const newToken = res.data.data.accessToken
      const newRefresh = res.data.data.refreshToken
      useAuthStore.getState().setToken(newToken)
      if (newRefresh) useAuthStore.getState().setRefreshToken?.(newRefresh)

      processQueue(null, newToken)
      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      useAuthStore.getState().logout()
      window.location.href = '/login'
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
