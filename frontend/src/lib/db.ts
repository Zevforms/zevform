// Compatibility layer that replaces supabase client calls with Go backend API calls
// This mimics the supabase query builder pattern so we don't rewrite 30+ component files

import { getAccessToken, clearTokens, auth as authApi } from './api'
import { env } from '@/lib/env'

const API_BASE = env.api.url

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  let response = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (response.status === 401 && token) {
    // Try refresh
    const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('zev_refresh_token') : null
    if (refreshToken) {
      const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      if (refreshRes.ok) {
        const data = await refreshRes.json()
        if (typeof window !== 'undefined') {
          localStorage.setItem('zev_access_token', data.access_token)
          localStorage.setItem('zev_refresh_token', data.refresh_token)
          document.cookie = `zev_token=${data.access_token}; path=/; max-age=604800; SameSite=Lax`
        }
        headers['Authorization'] = `Bearer ${data.access_token}`
        response = await fetch(`${API_BASE}${path}`, { ...options, headers })
      } else {
        clearTokens()
      }
    }
  }

  return response
}

// Auth compat
const auth = {
  async getUser() {
    try {
      const user = await authApi.me()
      return { data: { user }, error: null }
    } catch {
      return { data: { user: null }, error: null }
    }
  },
  async signOut() {
    clearTokens()
  },
  async updateUser(updates: { data?: Record<string, unknown>; email?: string; password?: string }) {
    try {
      if (updates.data?.full_name) {
        await apiFetch('/api/account', {
          method: 'PATCH',
          body: JSON.stringify({ full_name: updates.data.full_name }),
        })
      }
      if (updates.data?.avatar_url) {
        await apiFetch('/api/account', {
          method: 'PATCH',
          body: JSON.stringify({ avatar_url: updates.data.avatar_url }),
        })
      }
      if (updates.email) {
        await apiFetch('/api/account', {
          method: 'PATCH',
          body: JSON.stringify({ email: updates.email }),
        })
      }
      if (updates.password) {
        await apiFetch('/api/account/password', {
          method: 'PATCH',
          body: JSON.stringify({ new_password: updates.password }),
        })
      }
      return { error: null }
    } catch (error) {
      return { error: { message: error instanceof Error ? error.message : 'Update failed' } }
    }
  },
}

// Query builder compat - translates supabase-style queries to API calls
type QueryResult<T> = { data: T | null; error: { message: string } | null; count?: number | null }

class QueryBuilder<T = Record<string, unknown>> {
  private table: string
  private method: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
  private selectColumns = '*'
  private filters: Array<{ col: string; op: string; val: unknown }> = []
  private orderCol?: string
  private orderAsc = true
  private limitCount?: number
  private singleResult = false
  private insertData?: unknown
  private updateData?: unknown
  private returnData = false
  private countOpt?: string

  constructor(table: string) {
    this.table = table
  }

  select(columns = '*', opts?: { count?: string }) {
    // Only set method to 'select' if not already insert/update/upsert
    // In Supabase, .select() after .insert() means "return the inserted data"
    if (this.method === 'select' || !this.method) {
      this.method = 'select'
    } else {
      this.returnData = true
    }
    this.selectColumns = columns
    if (opts?.count) this.countOpt = opts.count
    return this
  }

  insert(data: unknown) {
    this.method = 'insert'
    this.insertData = data
    return this
  }

  update(data: unknown) {
    this.method = 'update'
    this.updateData = data
    return this
  }

  upsert(data: unknown) {
    this.method = 'upsert'
    this.insertData = data
    return this
  }

  delete() {
    this.method = 'delete'
    return this
  }

  eq(col: string, val: unknown) {
    this.filters.push({ col, op: 'eq', val })
    return this
  }

  neq(col: string, val: unknown) {
    this.filters.push({ col, op: 'neq', val })
    return this
  }

  in(col: string, vals: unknown[]) {
    this.filters.push({ col, op: 'in', val: vals })
    return this
  }

  gte(col: string, val: unknown) {
    this.filters.push({ col, op: 'gte', val })
    return this
  }

  lte(col: string, val: unknown) {
    this.filters.push({ col, op: 'lte', val })
    return this
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orderCol = col
    this.orderAsc = opts?.ascending ?? true
    return this
  }

  limit(count: number) {
    this.limitCount = count
    return this
  }

  single() {
    this.singleResult = true
    return this.execute() as Promise<QueryResult<T>>
  }

  maybeSingle() {
    this.singleResult = true
    return this.execute() as Promise<QueryResult<T>>
  }

  then(resolve: (value: QueryResult<T | T[]>) => void, reject?: (reason: unknown) => void) {
    return this.execute().then(resolve, reject)
  }

  private async execute(): Promise<QueryResult<T | T[]>> {
    try {
      const result = await this.route()
      return result
    } catch (error) {
      return { data: null, error: { message: error instanceof Error ? error.message : 'Unknown error' }, count: null }
    }
  }

  private async route(): Promise<QueryResult<T | T[]>> {
    // Map table + method + filters to Go backend API calls
    const table = this.table
    const idFilter = this.filters.find(f => f.col === 'id')
    const userIdFilter = this.filters.find(f => f.col === 'user_id')
    const workspaceIdFilter = this.filters.find(f => f.col === 'workspace_id')
    const formIdFilter = this.filters.find(f => f.col === 'form_id')

    switch (table) {
      case 'forms':
        return this.routeForms(idFilter, userIdFilter, workspaceIdFilter)
      case 'responses':
        return this.routeResponses(formIdFilter)
      case 'workspaces':
        return this.routeWorkspaces(idFilter)
      case 'workspace_members':
        return this.routeWorkspaceMembers(workspaceIdFilter, userIdFilter)
      case 'subscriptions':
        return this.routeSubscriptions(workspaceIdFilter)
      case 'workspace_domains':
        return this.routeDomains(workspaceIdFilter)
      case 'domain_urls':
        return this.routeDomainUrls()
      case 'api_keys':
        return this.routeApiKeys(workspaceIdFilter)
      case 'form_views':
        return this.routeFormViews(formIdFilter)
      case 'team_invitations':
        return this.routeInvitations(workspaceIdFilter)
      case 'profiles':
        return this.routeProfiles(idFilter)
      default:
        console.warn(`[db compat] Unhandled table: ${table}`)
        return { data: null, error: null }
    }
  }

  private async routeForms(idFilter?: { val: unknown }, userIdFilter?: { val: unknown }, wsFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (this.method === 'delete' && idFilter) {
      const res = await apiFetch(`/api/forms/${idFilter.val}`, { method: 'DELETE' })
      if (!res.ok) return { data: null, error: { message: 'Failed to delete form' } }
      return { data: null, error: null }
    }
    if (this.method === 'insert') {
      const payload = Array.isArray(this.insertData) ? this.insertData[0] : this.insertData
      const res = await apiFetch('/api/forms', { method: 'POST', body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) return { data: null, error: { message: data.error || 'Failed to create form' } }
      return { data: data as T, error: null }
    }
    if (this.method === 'update' && idFilter) {
      const res = await apiFetch(`/api/forms/${idFilter.val}`, { method: 'PATCH', body: JSON.stringify(this.updateData) })
      const data = await res.json()
      if (!res.ok) return { data: null, error: { message: data.error || 'Failed to update form' } }
      return { data: data as T, error: null }
    }
    if (idFilter) {
      const res = await apiFetch(`/api/forms/${idFilter.val}`)
      const data = await res.json()
      if (!res.ok) return { data: null, error: { message: 'Form not found' } }
      return { data: data as T, error: null }
    }
    // List forms - use workspace_id or user_id filter
    const wsId = wsFilter?.val || userIdFilter?.val
    const params = wsId ? `?workspace_id=${wsId}` : ''
    const res = await apiFetch(`/api/forms${params}`)
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch forms' } }
    const forms = data.forms || data || []
    return { data: forms as T[], error: null, count: forms.length }
  }

  private async routeResponses(formIdFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!formIdFilter) return { data: [], error: null, count: 0 }
    const res = await apiFetch(`/api/forms/${formIdFilter.val}/responses`)
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch responses' } }
    const responses = data.responses || data || []
    return { data: responses as T[], error: null, count: responses.length }
  }

  private async routeWorkspaces(idFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (idFilter) {
      const res = await apiFetch(`/api/workspaces/${idFilter.val}`)
      const data = await res.json()
      if (!res.ok) return { data: null, error: { message: 'Workspace not found' } }
      return { data: data as T, error: null }
    }
    const res = await apiFetch('/api/workspaces')
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch workspaces' } }
    return { data: (data.workspaces || data) as T[], error: null }
  }

  private async routeWorkspaceMembers(wsFilter?: { val: unknown }, userFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (this.method === 'insert') {
      return { data: null, error: null } // Handled by invitation flow
    }
    if (wsFilter) {
      const res = await apiFetch(`/api/workspaces/${wsFilter.val}/members`)
      const data = await res.json()
      if (!res.ok) return { data: null, error: { message: 'Failed to fetch members' } }
      const members = data.members || data || []
      if (userFilter) {
        const filtered = members.filter((m: Record<string, unknown>) => m.user_id === userFilter.val)
        return { data: this.singleResult ? (filtered[0] as T || null) : filtered as T[], error: null }
      }
      return { data: members as T[], error: null }
    }
    // User's memberships across all workspaces
    const res = await apiFetch('/api/workspaces')
    const data = await res.json()
    return { data: (data.workspaces || []) as T[], error: null }
  }

  private async routeSubscriptions(wsFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!wsFilter) return { data: null, error: null }
    const res = await apiFetch(`/api/billing/subscription?workspace_id=${wsFilter.val}`)
    if (!res.ok) return { data: null, error: null }
    const data = await res.json()
    return { data: data as T, error: null }
  }

  private async routeDomains(wsFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!wsFilter) return { data: [], error: null }
    const res = await apiFetch(`/api/workspaces/${wsFilter.val}/domains`)
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch domains' } }
    return { data: (data.domains || data || []) as T[], error: null }
  }

  private async routeDomainUrls(): Promise<QueryResult<T | T[]>> {
    const domainFilter = this.filters.find(f => f.col === 'domain_id')
    if (!domainFilter) return { data: [], error: null }
    // Domain URLs are fetched relative to the domain - need the workspace context
    // For now, return empty - the pretty-urls component will be updated
    return { data: [] as unknown as T[], error: null }
  }

  private async routeApiKeys(wsFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!wsFilter) return { data: [], error: null }
    const res = await apiFetch(`/api/workspaces/${wsFilter.val}/api-keys`)
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch API keys' } }
    return { data: (data.api_keys || data || []) as T[], error: null }
  }

  private async routeFormViews(formIdFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (this.method === 'insert' && formIdFilter) {
      await fetch(`${API_BASE}/api/forms/${formIdFilter.val}/views`, { method: 'POST' })
      return { data: null, error: null }
    }
    return { data: [] as unknown as T[], error: null, count: 0 }
  }

  private async routeInvitations(wsFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!wsFilter) return { data: [], error: null }
    const res = await apiFetch(`/api/workspaces/${wsFilter.val}/invitations`)
    const data = await res.json()
    if (!res.ok) return { data: null, error: { message: 'Failed to fetch invitations' } }
    return { data: (data.invitations || data || []) as T[], error: null }
  }

  private async routeProfiles(idFilter?: { val: unknown }): Promise<QueryResult<T | T[]>> {
    if (!idFilter) return { data: null, error: null }
    // Profile data comes from auth.me
    const user = await authApi.me()
    if (user && user.id === idFilter.val) {
      return { data: user as T, error: null }
    }
    return { data: null, error: null }
  }
}

// Storage compat (for avatar upload in settings-modal)
const storage = {
  from(bucket: string) {
    return {
      async upload(path: string, file: File) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', bucket === 'avatars' ? 'avatar' : 'workspace')
        formData.append('path', path)

        const token = getAccessToken()
        const res = await fetch(`${API_BASE}/api/upload`, {
          method: 'POST',
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
          body: formData,
        })
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Upload failed' }))
          return { data: null, error: { message: err.error || 'Upload failed' } }
        }
        const data = await res.json()
        return { data: { path: data.url || data.key || path }, error: null }
      },
      getPublicUrl(path: string) {
        // If it's already a full URL, return as-is
        if (path.startsWith('http')) return { data: { publicUrl: path } }
        return { data: { publicUrl: `${API_BASE}/api/upload/presign?key=${encodeURIComponent(path)}` } }
      },
    }
  },
}

// RPC compat
async function rpc(fnName: string, params: Record<string, unknown>) {
  const res = await apiFetch(`/api/rpc/${fnName}`, {
    method: 'POST',
    body: JSON.stringify(params),
  })
  const data = await res.json().catch(() => null)
  return { data, error: res.ok ? null : { message: 'RPC call failed' } }
}

// Main export - mimics createClient() return shape
export function createClient() {
  return {
    auth,
    storage,
    rpc,
    from<T = Record<string, unknown>>(table: string) {
      return new QueryBuilder<T>(table)
    },
  }
}
