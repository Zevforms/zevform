import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { WorkspaceSettings } from '@/components/app/settings/workspace-settings'

export default async function SettingsPage() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const userRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!userRes.ok) redirect('/login')
  const user = await userRes.json()

  const wsRes = await serverFetch('/api/workspaces', cookieHeader)
  const wsData = wsRes.ok ? await wsRes.json() : null
  const workspacesList = wsData?.workspaces || wsData || []
  const workspace = workspacesList[0] || null

  const workspaceProps = workspace ? {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug || '',
    icon: workspace.icon || '',
  } : null

  return <WorkspaceSettings userId={user.id} workspace={workspaceProps} />
}
