// API client for the Go backend at api.zevform.com

import { env } from '@/lib/env'

const API_BASE = env.api.url

// Token management
const TOKEN_KEY = 'zev_access_token'
const REFRESH_KEY = 'zev_refresh_token'

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(REFRESH_KEY)
}

export function setTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(TOKEN_KEY, accessToken)
  localStorage.setItem(REFRESH_KEY, refreshToken)
  // Also set cookie for SSR middleware
  document.cookie = `zev_token=${accessToken}; path=/; max-age=604800; SameSite=Lax`
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  document.cookie = 'zev_token=; path=/; max-age=0'
}

// API fetch wrapper with auto-refresh
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  }

  // Don't set Content-Type for FormData (let browser set boundary)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json'
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  // Auto-refresh on 401
  if (response.status === 401 && token) {
    const refreshed = await refreshAccessToken()
    if (refreshed) {
      headers['Authorization'] = `Bearer ${getAccessToken()}`
      response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      })
    }
  }

  return response
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return false

  try {
    const response = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })

    if (!response.ok) {
      clearTokens()
      return false
    }

    const data = await response.json()
    setTokens(data.access_token, data.refresh_token)
    return true
  } catch {
    clearTokens()
    return false
  }
}

// Server-side fetch (reads token from cookie in headers)
export async function serverFetch(path: string, cookieHeader?: string): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (cookieHeader) {
    // Extract token from cookie
    const match = cookieHeader.match(/zev_token=([^;]+)/)
    if (match) {
      headers['Authorization'] = `Bearer ${match[1]}`
    }
  }

  return fetch(`${API_BASE}${path}`, { headers, cache: 'no-store' })
}

// ============ Auth API ============

export const auth = {
  async signup(email: string, password: string, fullName: string) {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, full_name: fullName }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Signup failed')
    setTokens(data.access_token, data.refresh_token)
    return data
  },

  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Login failed')
    setTokens(data.access_token, data.refresh_token)
    return data
  },

  async me() {
    const res = await apiFetch('/api/auth/me')
    if (!res.ok) return null
    return res.json()
  },

  async forgotPassword(email: string) {
    const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed to send reset email')
    return data
  },

  async resetPassword(token: string, password: string) {
    const res = await fetch(`${API_BASE}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed to reset password')
    return data
  },

  async googleLogin(next?: string) {
    const callbackUrl = `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`
    // Redirect to Go backend Google OAuth
    window.location.href = `${API_BASE}/api/auth/google?redirect=${encodeURIComponent(callbackUrl)}`
  },

  logout() {
    clearTokens()
  },
}

// ============ Workspaces API ============

export const workspaces = {
  async list() {
    const res = await apiFetch('/api/workspaces')
    if (!res.ok) throw new Error('Failed to fetch workspaces')
    return res.json()
  },

  async get(id: string) {
    const res = await apiFetch(`/api/workspaces/${id}`)
    if (!res.ok) throw new Error('Failed to fetch workspace')
    return res.json()
  },

  async create(data: { name: string; slug?: string }) {
    const res = await apiFetch('/api/workspaces', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to create workspace')
    return result
  },

  async update(id: string, data: { name?: string; slug?: string; icon?: string }) {
    const res = await apiFetch(`/api/workspaces/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to update workspace')
    return result
  },

  async delete(id: string) {
    const res = await apiFetch(`/api/workspaces/${id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete workspace')
  },

  // Members
  async listMembers(workspaceId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/members`)
    if (!res.ok) throw new Error('Failed to fetch members')
    return res.json()
  },

  async updateMember(workspaceId: string, memberId: string, role: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    })
    if (!res.ok) throw new Error('Failed to update member')
    return res.json()
  },

  async removeMember(workspaceId: string, memberId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/members/${memberId}`, {
      method: 'DELETE',
    })
    if (!res.ok) throw new Error('Failed to remove member')
  },

  // API Keys
  async listApiKeys(workspaceId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/api-keys`)
    if (!res.ok) throw new Error('Failed to fetch API keys')
    return res.json()
  },

  async createApiKey(workspaceId: string, name: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/api-keys`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to create API key')
    return result
  },

  async deleteApiKey(workspaceId: string, keyId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/api-keys/${keyId}`, {
      method: 'DELETE',
    })
    if (!res.ok) throw new Error('Failed to delete API key')
  },

  // Domains
  async listDomains(workspaceId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/domains`)
    if (!res.ok) throw new Error('Failed to fetch domains')
    return res.json()
  },

  async addDomain(workspaceId: string, data: { domain: string; type: string }) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/domains`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to add domain')
    return result
  },

  async deleteDomain(workspaceId: string, domainId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/domains/${domainId}`, {
      method: 'DELETE',
    })
    if (!res.ok) throw new Error('Failed to delete domain')
  },

  async verifyDomain(workspaceId: string, domainId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/domains/${domainId}/verify`, {
      method: 'POST',
    })
    return res.json()
  },

  async getDomainStatus(workspaceId: string, domainId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/domains/${domainId}/status`)
    return res.json()
  },

  // Invitations
  async listInvitations(workspaceId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/invitations`)
    if (!res.ok) throw new Error('Failed to fetch invitations')
    return res.json()
  },

  async createInvitation(workspaceId: string, data: { email: string; role: string }) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/invitations`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to create invitation')
    return result
  },

  async deleteInvitation(workspaceId: string, invitationId: string) {
    const res = await apiFetch(`/api/workspaces/${workspaceId}/invitations/${invitationId}`, {
      method: 'DELETE',
    })
    if (!res.ok) throw new Error('Failed to delete invitation')
  },
}

// ============ Forms API ============

export const forms = {
  async list(workspaceId: string) {
    const res = await apiFetch(`/api/forms?workspace_id=${workspaceId}`)
    if (!res.ok) throw new Error('Failed to fetch forms')
    return res.json()
  },

  async get(formId: string) {
    const res = await apiFetch(`/api/forms/${formId}`)
    if (!res.ok) throw new Error('Failed to fetch form')
    return res.json()
  },

  async create(data: Record<string, unknown>) {
    const res = await apiFetch('/api/forms', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to create form')
    return result
  },

  async update(formId: string, data: Record<string, unknown>) {
    const res = await apiFetch(`/api/forms/${formId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to update form')
    return result
  },

  async delete(formId: string) {
    const res = await apiFetch(`/api/forms/${formId}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete form')
  },

  async submit(formId: string, data: Record<string, unknown>) {
    const res = await fetch(`${API_BASE}/api/forms/${formId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to submit form')
    return result
  },

  async getResponses(formId: string) {
    const res = await apiFetch(`/api/forms/${formId}/responses`)
    if (!res.ok) throw new Error('Failed to fetch responses')
    return res.json()
  },

  async getAnalytics(formId: string) {
    const res = await apiFetch(`/api/forms/${formId}/analytics`)
    if (!res.ok) throw new Error('Failed to fetch analytics')
    return res.json()
  },

  async recordView(formId: string) {
    await fetch(`${API_BASE}/api/forms/${formId}/views`, { method: 'POST' })
  },

  async getWebhookLogs(formId: string) {
    const res = await apiFetch(`/api/forms/${formId}/webhook-logs`)
    if (!res.ok) throw new Error('Failed to fetch webhook logs')
    return res.json()
  },

  async verifyPassword(formId: string, password: string) {
    const res = await fetch(`${API_BASE}/api/forms/${formId}/verify-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    return res.json()
  },

  // Public form (no auth needed)
  async getPublic(formId: string) {
    const res = await fetch(`${API_BASE}/api/forms/${formId}/public`, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json()
  },
}

// ============ Analytics API ============

export const analytics = {
  async overview(workspaceId: string, period?: string) {
    const params = new URLSearchParams({ workspace_id: workspaceId })
    if (period) params.set('period', period)
    const res = await apiFetch(`/api/analytics?${params}`)
    if (!res.ok) throw new Error('Failed to fetch analytics')
    return res.json()
  },

  async funnel(formId: string) {
    const res = await apiFetch(`/api/analytics/funnel?form_id=${formId}`)
    if (!res.ok) throw new Error('Failed to fetch funnel')
    return res.json()
  },

  async dropOff(formId: string) {
    const res = await apiFetch(`/api/analytics/drop-off?form_id=${formId}`)
    if (!res.ok) throw new Error('Failed to fetch drop-off')
    return res.json()
  },
}

// ============ AI API ============

export const ai = {
  async generateForm(prompt: string, workspaceId: string) {
    const res = await apiFetch('/api/ai/forms', {
      method: 'POST',
      body: JSON.stringify({ action: 'generate-form', prompt, workspaceId }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to generate form')
    return result
  },

  async getInsights(formId: string) {
    const res = await apiFetch('/api/ai/insights', {
      method: 'POST',
      body: JSON.stringify({ action: 'insights', formId }),
    })
    if (!res.ok) throw new Error('Failed to fetch insights')
    return res.json()
  },

  async getUsage() {
    const res = await apiFetch('/api/ai/count')
    if (!res.ok) throw new Error('Failed to fetch AI usage')
    return res.json()
  },
}

// ============ Billing API ============

export const billing = {
  async getSubscription(workspaceId: string) {
    const res = await apiFetch(`/api/billing/subscription?workspace_id=${workspaceId}`)
    if (!res.ok) return null
    return res.json()
  },

  async createCheckout(workspaceId: string, plan: string, billingCycle: string) {
    const res = await apiFetch('/api/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ workspaceId, plan, billingCycle }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to create checkout')
    return result
  },

  async cancel(workspaceId: string) {
    const res = await apiFetch('/api/billing/cancel', {
      method: 'POST',
      body: JSON.stringify({ workspaceId }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to cancel subscription')
    return result
  },

  async getPortal(workspaceId: string) {
    const res = await apiFetch('/api/billing/portal', {
      method: 'POST',
      body: JSON.stringify({ workspaceId }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to get billing portal')
    return result
  },
}

// ============ Credits API ============

export const credits = {
  async purchase(workspaceId: string, packId: string) {
    const res = await apiFetch('/api/credits/purchase', {
      method: 'POST',
      body: JSON.stringify({ workspaceId, pack: packId }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to purchase credits')
    return result
  },

  async history(workspaceId: string) {
    const res = await apiFetch(`/api/credits/history?workspace_id=${workspaceId}`)
    if (!res.ok) throw new Error('Failed to fetch credit history')
    return res.json()
  },
}

// ============ Upload API ============

export const uploads = {
  async upload(file: File, type: string, workspaceId: string) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)
    formData.append('workspace_id', workspaceId)

    const res = await apiFetch('/api/upload', {
      method: 'POST',
      body: formData,
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to upload file')
    return result
  },

  async getPresignedUrl(filename: string, contentType?: string, category?: string) {
    const res = await apiFetch('/api/upload/presign', {
      method: 'POST',
      body: JSON.stringify({ filename, content_type: contentType || 'application/octet-stream', category: category || 'uploads' }),
    })
    if (!res.ok) throw new Error('Failed to get presigned URL')
    return res.json()
  },
}

// ============ Integrations API ============

export const integrations = {
  async getOAuthStatus(workspaceId: string) {
    const res = await apiFetch(`/api/integrations/oauth/status?workspace_id=${workspaceId}`)
    if (!res.ok) throw new Error('Failed to fetch OAuth status')
    return res.json()
  },

  async disconnect(provider: string, workspaceId: string) {
    const res = await apiFetch(`/api/integrations/oauth/${provider}`, {
      method: 'DELETE',
      body: JSON.stringify({ workspace_id: workspaceId }),
    })
    if (!res.ok) throw new Error('Failed to disconnect')
    return res.json()
  },

  initOAuth(provider: string, workspaceId: string) {
    // Map provider names to backend OAuth routes
    const providerRoute = provider === 'google_sheets' ? 'google-sheets' : provider
    window.location.href = `${API_BASE}/api/auth/${providerRoute}?workspace_id=${workspaceId}&redirect=${encodeURIComponent(window.location.origin + '/settings')}`
  },

  async test(provider: string, workspaceId: string) {
    const res = await apiFetch('/api/integrations/test', {
      method: 'POST',
      body: JSON.stringify({ provider, workspace_id: workspaceId }),
    })
    return res.json()
  },
}

// ============ Notifications API ============

export const notifications = {
  async getPreferences(workspaceId: string) {
    const res = await apiFetch(`/api/notifications/preferences?workspace_id=${workspaceId}`)
    if (!res.ok) throw new Error('Failed to fetch preferences')
    return res.json()
  },

  async updatePreferences(workspaceId: string, prefs: Record<string, boolean>) {
    const res = await apiFetch('/api/notifications/preferences', {
      method: 'POST',
      body: JSON.stringify({ workspace_id: workspaceId, ...prefs }),
    })
    if (!res.ok) throw new Error('Failed to update preferences')
    return res.json()
  },
}

// ============ Invitations API (public) ============

export const invitations = {
  async get(token: string) {
    const res = await fetch(`${API_BASE}/api/invitations/${token}`)
    if (!res.ok) throw new Error('Invalid invitation')
    return res.json()
  },

  async accept(token: string) {
    const res = await apiFetch(`/api/invitations/${token}/accept`, {
      method: 'POST',
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to accept invitation')
    return result
  },

  async decline(token: string) {
    const res = await apiFetch(`/api/invitations/${token}/decline`, {
      method: 'POST',
    })
    if (!res.ok) throw new Error('Failed to decline invitation')
  },
}

// ============ Account API ============

export const account = {
  async updateProfile(data: { full_name?: string; avatar_url?: string }) {
    const res = await apiFetch('/api/account', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to update profile')
    return result
  },

  async deleteAccount() {
    const res = await apiFetch('/api/account', { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete account')
    clearTokens()
  },

  async updatePassword(currentPassword: string, newPassword: string) {
    const res = await apiFetch('/api/account/password', {
      method: 'PATCH',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to update password')
    return result
  },
}

// ============ Contact API ============

export const contact = {
  async send(data: { name: string; email: string; subject: string; message: string }) {
    const res = await fetch(`${API_BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to send message')
    return result
  },
}

// ============ Waitlist API ============

export const waitlist = {
  async join(email: string, source?: string) {
    const res = await fetch(`${API_BASE}/api/waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, source }),
    })
    const result = await res.json()
    if (!res.ok) throw new Error(result.error || 'Failed to join waitlist')
    return result
  },
}
