import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormTabsLayout } from '@/components/app/responses/form-tabs-layout'
import { InsightsView } from '@/components/app/responses/insights-view'
import type { Form, Response } from '@/types/database'

interface InsightsPageProps {
  params: Promise<{ id: string }>
}

export default async function InsightsPage({ params }: InsightsPageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const form = await formRes.json() as Form

  const responsesRes = await serverFetch(`/api/forms/${id}/responses`, cookieHeader)
  let responses: Response[] = []
  if (responsesRes.ok) {
    const data = await responsesRes.json()
    responses = Array.isArray(data) ? data : (data.responses || [])
  }

  return (
    <FormTabsLayout form={form}>
      <InsightsView form={form} responses={responses} />
    </FormTabsLayout>
  )
}
