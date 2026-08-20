import { apiUrl, getStoredToken } from './auth/auth'

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  const token = getStoredToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(apiUrl(path), { ...options, headers })
  if (!res.ok) {
    const detail = await res.json().catch(() => null)
    throw new Error(detail?.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

async function upload(path, formData) {
  const headers = {}
  const token = getStoredToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(apiUrl(path), { method: 'POST', body: formData, headers })
  if (!res.ok) {
    const detail = await res.json().catch(() => null)
    throw new Error(detail?.detail || `Upload failed (${res.status})`)
  }
  return res.json()
}

const get = (path) => request(path)
const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body || {}) })
const patch = (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body || {}) })
const del = (path) => request(path, { method: 'DELETE' })

export const api = {
  upload: (files) => {
    const formData = new FormData()
    for (const f of files) formData.append('files', f)
    return upload('/upload', formData)
  },
  dashboard: {
    overview: () => get('/dashboard/overview'),
    performance: () => get('/dashboard/performance'),
    platformDistribution: () => get('/dashboard/platform-distribution'),
    recentActivity: (limit = 10) => get(`/dashboard/recent-activity?limit=${limit}`),
    quickActions: () => get('/dashboard/quick-actions'),
    performanceChart: (days = 7) => get(`/dashboard/performance-chart?days=${days}`),
  },
  campaigns: {
    list: (params = {}) => {
      const q = new URLSearchParams()
      if (params.platform) q.set('platform', params.platform)
      if (params.status) q.set('status', params.status)
      if (params.search) q.set('search', params.search)
      return get(`/campaigns?${q.toString()}`)
    },
    get: (id) => get(`/campaigns/${id}`),
    create: (payload) => post('/campaigns', payload),
    update: (id, payload) => patch(`/campaigns/${id}`, payload),
    remove: (id) => del(`/campaigns/${id}`),
    duplicate: (id) => post(`/campaigns/${id}/duplicate`),
  },
  social: {
    posts: (params = {}) => {
      const q = new URLSearchParams()
      if (params.platform) q.set('platform', params.platform)
      if (params.status) q.set('status', params.status)
      return get(`/social/posts?${q.toString()}`)
    },
    generate: (payload) => post('/social/generate', payload),
    perfect: (payload) => post('/social/perfect', payload),
    createPost: (payload) => post('/social/posts', payload),
    publish: (id) => post(`/social/posts/${id}/publish`),
    schedule: (id, payload) => post(`/social/posts/${id}/schedule`, payload),
    updatePost: (id, payload) => patch(`/social/posts/${id}`, payload),
    removePost: (id) => del(`/social/posts/${id}`),
    performance: () => get('/social/performance'),
  },
  email: {
    campaigns: (params = {}) => {
      const q = new URLSearchParams()
      if (params.status) q.set('status', params.status)
      return get(`/email/campaigns?${q.toString()}`)
    },
    create: (payload) => post('/email/campaigns', payload),
    send: (id) => post(`/email/campaigns/${id}/send`),
    remove: (id) => del(`/email/campaigns/${id}`),
    analytics: () => get('/email/analytics'),
  },
  whatsapp: {
    messages: (params = {}) => {
      const q = new URLSearchParams()
      if (params.status) q.set('status', params.status)
      return get(`/whatsapp/messages?${q.toString()}`)
    },
    create: (payload) => post('/whatsapp/messages', payload),
    send: (id) => post(`/whatsapp/messages/${id}/send`),
    remove: (id) => del(`/whatsapp/messages/${id}`),
    analytics: () => get('/whatsapp/analytics'),
  },
  google: {
    posts: (params = {}) => {
      const q = new URLSearchParams()
      if (params.status) q.set('status', params.status)
      return get(`/google/posts?${q.toString()}`)
    },
    create: (payload) => post('/google/posts', payload),
    publish: (id) => post(`/google/posts/${id}/publish`),
    remove: (id) => del(`/google/posts/${id}`),
    analytics: () => get('/google/analytics'),
  },
  analytics: {
    summary: (days = 30) => get(`/analytics/summary?days=${days}`),
    trend: (days = 30) => get(`/analytics/trend?days=${days}`),
    platforms: () => get('/analytics/platforms'),
    sentiment: () => get('/analytics/sentiment'),
  },
  settings: {
    get: () => get('/settings'),
    update: (payload) => patch('/settings', payload),
    meta: () => get('/settings/meta'),
    exportData: () => get('/settings/export'),
    importData: (payload) => post('/settings/import', payload),
    clearAll: () => post('/settings/clear-all', {}),
    changePassword: (payload) => post('/settings/change-password', payload),
  },
  setup: {
    status: () => get('/setup/status'),
  },
}