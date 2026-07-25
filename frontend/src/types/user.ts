// Application types (replaces Supabase types)

export interface User {
  id: string
  email: string
  full_name: string
  avatar_url: string
  created_at: string
  updated_at: string
  user_metadata?: {
    full_name?: string
    avatar_url?: string
  }
}

export interface Workspace {
  id: string
  name: string
  slug: string
  icon: string
  owner_id: string
  created_at: string
}

export interface WorkspaceMember {
  id: string
  workspace_id: string
  user_id: string
  role: 'owner' | 'admin' | 'member' | 'viewer'
  created_at: string
  email?: string
  full_name?: string
  avatar_url?: string
}
