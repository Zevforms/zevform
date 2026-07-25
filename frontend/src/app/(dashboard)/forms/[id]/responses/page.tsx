import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { serverFetch } from '@/lib/api'
import { FormTabsLayout } from '@/components/app/responses/form-tabs-layout'
import { ResponsesView } from '@/components/app/responses/responses-view'
import type { Form, Response } from '@/types/database'

interface ResponsesPageProps {
  params: Promise<{ id: string }>
}

export default async function ResponsesPage({ params }: ResponsesPageProps) {
  const { id } = await params
  const cookieStore = await cookies()
  const cookieHeader = cookieStore.toString()

  const meRes = await serverFetch('/api/auth/me', cookieHeader)
  if (!meRes.ok) redirect('/login')

  const formRes = await serverFetch(`/api/forms/${id}`, cookieHeader)
  if (!formRes.ok) redirect('/home')
  const form = await formRes.json() as Form

  // Check if workspace has pro plan
  const isPro = false // TODO: Get from billing API

  const responsesRes = await serverFetch(`/api/forms/${id}/responses`, cookieHeader)
  let responses: Response[] = []
  if (responsesRes.ok) {
    const data = await responsesRes.json()
    responses = Array.isArray(data) ? data : (data.responses || [])
  }

  const completedCount = responses.filter(r => r.metadata?.isComplete !== false).length
  const partialCount = responses.length - completedCount

  return (
    <FormTabsLayout form={form}>
      <ResponsesView 
        form={form} 
        responses={responses}
        completedCount={completedCount}
        partialCount={partialCount}
        isPro={isPro}
      />
    </FormTabsLayout>
  )
}
