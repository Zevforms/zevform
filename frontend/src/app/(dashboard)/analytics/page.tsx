import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { AnalyticsDashboard } from '@/components/app/analytics/analytics-dashboard'

export default async function AnalyticsPage() {
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')
  const user = await meRes.json()

  // Fetch workspaces to get forms
  const wsRes = await serverFetch('/api/workspaces', cookieHeader)
  const workspaces = wsRes.ok ? await wsRes.json() : []
  const activeWs = workspaces[0]

  let forms: { id: string; title: string }[] = []
  if (activeWs) {
    const formsRes = await serverFetch(`/api/forms?workspace_id=${activeWs.id}`, cookieHeader)
    if (formsRes.ok) {
      const allForms = await formsRes.json()
      forms = (Array.isArray(allForms) ? allForms : []).map((f: { id: string; title: string }) => ({ id: f.id, title: f.title }))
    }
  }

  return (
    <div className="w-full">
      <AnalyticsDashboard forms={forms} />
    </div>
  )
}
